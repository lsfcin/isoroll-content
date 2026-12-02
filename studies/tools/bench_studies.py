# Benchmark Study #2: per-pass GPU ms for a matrix of page states
"""Benchmark Study #2: per-pass GPU ms for a matrix of page states, each loaded fresh (prof=1, frozen scene).

  bench_studies.py --label baseline [--qs "aa=ss15c&rscale=0.75"] [--states hades-ss15c,mobile] [--seconds 4] [--launch "--arg ..."]

--flat-out lifts the 60 fps cap so the GPU runs at full clocks (under vsync it idles down and ms inflate).
Writes _shots/bench-<label>.json and .md and prints the table. Default launch reaches the real GPU
(ANGLE on GL = Mesa, the Intel iGPU that is the perf target); verify_studies.py's SwiftShader args are CPU. --qs params come first in the URL, so they win over the matrix; an --ab arm comes next, so it wins over its state.
"""
import argparse
import json
import re
import shlex
import statistics
import sys
from pathlib import Path

from playwright.sync_api import sync_playwright

sys.path.insert(0, str(Path(__file__).resolve().parent))  # python -I drops the script dir
import verify_shots as vs  # noqa: E402

LAUNCH = '--use-angle=gl --enable-gpu --ignore-gpu-blocklist'  # gl = Mesa on the Intel iGPU, the perf target; vulkan picks the NVIDIA dGPU
FLAT_OUT = ' --disable-gpu-vsync --disable-frame-rate-limit'  # GPU stays at full clocks, fps is not capped to 60
VIEWPORT = {'width': 1440, 'height': 900}
DPR = 1.5
PRESETS = ['hades', 'frieren', 'orbitals']
AA_SOURCE = Path(__file__).resolve().parent.parent / 'npr-aa.js'
AAS = re.findall(r"'([^']+)'", re.search(r'AA_MODES = \[([^\]]*)\]', AA_SOURCE.read_text()).group(1))  # the page's own list
VIEWPORT_SOURCE = Path(__file__).resolve().parent.parent / 'npr-viewport.js'
MAX_ZOOM = re.search(r'MAX_ZOOM\s*=\s*([0-9.]+)', VIEWPORT_SOURCE.read_text()).group(1)
DEVICES = [('desktop', ''), ('mobile', 'mobile=1')]
PASSES = ['shadows', 'beauty', 'edge', 'mask', 'comp', 'final']
GPU_JS = """() => {
  const gl = document.createElement('canvas').getContext('webgl2');
  const e = gl.getExtension('WEBGL_debug_renderer_info');
  return e ? gl.getParameter(e.UNMASKED_RENDERER_WEBGL) : 'unknown';
}"""


def matrix():
    """[(name, query)] for every preset x aa x device."""
    return [(f'{preset}-{aa}-{dev}', f'preset={preset}&aa={aa}&{extra}') for preset in PRESETS for aa in AAS for dev, extra in DEVICES]


def parse_zooms(spec):
    """Expand comma-separated zoom list, resolving 'max' to the page's MAX_ZOOM."""
    return [MAX_ZOOM if z == 'max' else z for z in (s.strip() for s in spec.split(',')) if z]


def expand_zooms(states, zooms):
    """Expand each (name, query) across zooms, appending -z<v> and zoom=<v>."""
    return [(f'{name}-z{z}', f'{query.rstrip("&")}&zoom={z}') for name, query in states for z in zooms]


def run_state(browser, base, query, args):
    """run_once with one retry (a page now and then never gets ready); a second failure is recorded, not raised."""
    for attempt in range(2):
        try:
            return run_once(browser, base, query, args)
        except Exception as e:  # noqa: BLE001 - playwright timeouts
            last = str(e).splitlines()[0]
    return {'fps': 0, 'p95': None, 'gpuMs': None, 'syncMs': None, 'syncP95': None, 'passes': {}, 'draws': 0, 'errors': [last]}


def run_once(browser, base, query, args):
    """Load one state fresh, let it run, return its __studyStats (plus errors)."""
    errs = []
    page = browser.new_page(viewport=VIEWPORT, device_scale_factor=DPR)
    page.on('pageerror', lambda e: errs.append(str(e)))
    parts = [args.qs, query, vs.FREEZE, '' if args.no_prof else 'prof=1', 'sync=1' if args.sync else '']
    page.goto(f'{base}/{vs.TOON}?' + '&'.join(p for p in parts if p), wait_until='networkidle')
    try:
        page.wait_for_function('window.__studyReady === true', timeout=30000)
    except Exception:
        page.close()
        raise
    page.wait_for_timeout(int(args.seconds * 1000))
    stats = page.evaluate('window.__studyStats')
    page.close()
    return {**stats, 'errors': errs}


def fmt(v, digits=1):
    return '-' if v is None else f'{v:.{digits}f}'


def fmt_delta(v, digits=1):
    return '-' if v is None else f'{v:+.{digits}f}'


def median_of(vals):
    nums = [v for v in vals if v is not None]
    return statistics.median(nums) if nums else None


def summarize_arm(arm_runs):
    return {
        'gpuMs': median_of([r.get('gpuMs') for r in arm_runs]),
        'syncMs': median_of([r.get('syncMs') for r in arm_runs]),
        'passes': {p: median_of([r.get('passes', {}).get(p) for r in arm_runs]) for p in PASSES},
    }


def diff_summary(a, b):
    sub = lambda x, y: None if x is None or y is None else y - x
    return {
        'gpuMs': sub(a['gpuMs'], b['gpuMs']),
        'syncMs': sub(a['syncMs'], b['syncMs']),
        'passes': {p: sub(a['passes'].get(p), b['passes'].get(p)) for p in PASSES},
    }


def run_ab_state(browser, base, query, qs_a, qs_b, args):
    """Run A, B, A, B, ... args.rounds times each, interleaved; return runs, medians, and B-A."""
    runs = {'A': [], 'B': []}
    for _ in range(args.rounds):
        for arm, extra in (('A', qs_a), ('B', qs_b)):
            q = f'{extra}&{query}' if extra else query  # first occurrence wins in the page, so the arm goes before the state
            runs[arm].append(run_state(browser, base, q, args))
    med_a, med_b = summarize_arm(runs['A']), summarize_arm(runs['B'])
    return {'runs': runs, 'A': med_a, 'B': med_b, 'delta': diff_summary(med_a, med_b)}


def table(results, sync=False):
    sync_cols = ['sync ms', 'sync p95'] if sync else []
    head = ['state', 'fps', 'p50', 'p95', 'gpu ms'] + sync_cols + PASSES + ['draws']
    rows = ['| ' + ' | '.join(head) + ' |', '|' + '---|' * len(head)]
    for name, s in results.items():
        cells = [name, str(s['fps']), fmt(s.get('p50')), fmt(s['p95']), fmt(s['gpuMs'])]
        if sync:
            cells += [fmt(s.get('syncMs')), fmt(s.get('syncP95'))]
        cells += [fmt(s['passes'].get(p)) for p in PASSES] + [str(s['draws'])]
        rows.append('| ' + ' | '.join(cells) + ' |')
    return '\n'.join(rows)


def ab_table(results, sync=False):
    sync_cols = ['sync ms'] if sync else []
    head = ['state', 'arm', 'gpu ms'] + sync_cols + PASSES
    rows = ['| ' + ' | '.join(head) + ' |', '|' + '---|' * len(head)]
    for name, entry in results.items():
        for arm, f in (('A', fmt), ('B', fmt), ('delta', fmt_delta)):
            s = entry[arm]
            label = 'B-A' if arm == 'delta' else arm
            cells = [name, label, f(s['gpuMs'])]
            if sync:
                cells += [f(s.get('syncMs'))]
            cells += [f(s['passes'].get(p)) for p in PASSES]
            rows.append('| ' + ' | '.join(cells) + ' |')
    return '\n'.join(rows)


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument('--label', default='run')
    ap.add_argument('--qs', default='', help='extra URL params for every state')
    ap.add_argument('--states', default='', help='comma list of substrings; keep states containing any')
    ap.add_argument('--seconds', type=float, default=4)
    ap.add_argument('--launch', default=LAUNCH, help='chromium args (default: real GPU via Vulkan)')
    ap.add_argument('--flat-out', action='store_true', help='append vsync-off flags to the launch args')
    ap.add_argument('--no-prof', action='store_true', help='whole-frame gpu only, no per-pass timers')
    ap.add_argument('--zooms', default='1', help='comma list of zooms (e.g. 1,0.5,0.8,max; default: 1)')
    ap.add_argument('--sync', action='store_true', help='append sync=1 (readPixels GPU completion) and report sync ms / sync p95')
    ap.add_argument('--ab', default='', help='interleaved A/B comparison: "QS_A|QS_B"')
    ap.add_argument('--rounds', type=int, default=3, help='rounds per arm for --ab (default: 3)')
    args = ap.parse_args()
    if args.ab and '|' not in args.ab:
        ap.error('--ab must be "QS_A|QS_B"')
    if args.rounds < 1:
        ap.error('--rounds must be >= 1')
    keep = [k for k in args.states.split(',') if k]
    selected = [(n, q) for n, q in matrix() if not keep or any(k in n for k in keep)]
    states = expand_zooms(selected, parse_zooms(args.zooms))
    httpd, base = vs.start_server()
    results = {}
    with sync_playwright() as p:
        browser = p.chromium.launch(headless=True, args=shlex.split(args.launch + (FLAT_OUT if args.flat_out else '')))
        gpu_page = browser.new_page()
        renderer = gpu_page.evaluate(GPU_JS)
        gpu_page.close()
        if args.ab:
            qs_a, qs_b = args.ab.split('|', 1)
            for name, query in states:
                results[name] = run_ab_state(browser, base, query, qs_a, qs_b, args)
                print(f'{name}: gpu B-A {fmt_delta(results[name]["delta"]["gpuMs"])} ms', flush=True)
        else:
            for name, query in states:
                results[name] = run_state(browser, base, query, args)
                sync_msg = f' | sync {fmt(results[name].get("syncMs"))} ms' if args.sync else ''
                print(f'{name}: gpu {fmt(results[name]["gpuMs"])} ms{sync_msg}', flush=True)
        browser.close()
    httpd.shutdown()
    out = vs.STUDIES / '_shots'
    out.mkdir(exist_ok=True)
    (out / f'bench-{args.label}.json').write_text(json.dumps({'renderer': renderer, 'args': vars(args), 'results': results}, indent=1))
    tbl = ab_table(results, sync=args.sync) if args.ab else table(results, sync=args.sync)
    md = f'renderer: {renderer}\n\n{tbl}\n'
    (out / f'bench-{args.label}.md').write_text(md)
    print(md)


if __name__ == '__main__':
    main()
