# Benchmark Study #2: per-pass GPU ms for a matrix of page states
"""Benchmark Study #2: per-pass GPU ms for a matrix of page states, each loaded fresh (prof=1, frozen scene).

  bench_studies.py --label baseline [--qs "aa=ss15c&rscale=0.75"] [--states hades-ss15c,mobile] [--seconds 4] [--launch "--arg ..."]

--flat-out lifts the 60 fps cap so the GPU runs at full clocks (under vsync it idles down and ms inflate).
Writes _shots/bench-<label>.json and .md and prints the table. Default launch reaches the real GPU
(ANGLE on GL = Mesa, the Intel iGPU that is the perf target); verify_studies.py's SwiftShader args are CPU. --qs params come first in the URL, so they win over the matrix.
"""
import argparse
import json
import re
import shlex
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


def run_state(browser, base, query, args):
    """run_once with one retry (a page now and then never gets ready); a second failure is recorded, not raised."""
    for attempt in range(2):
        try:
            return run_once(browser, base, query, args)
        except Exception as e:  # noqa: BLE001 - playwright timeouts
            last = str(e).splitlines()[0]
    return {'fps': 0, 'p95': None, 'gpuMs': None, 'passes': {}, 'draws': 0, 'errors': [last]}


def run_once(browser, base, query, args):
    """Load one state fresh, let it run, return its __studyStats (plus errors)."""
    errs = []
    page = browser.new_page(viewport=VIEWPORT, device_scale_factor=DPR)
    page.on('pageerror', lambda e: errs.append(str(e)))
    parts = [args.qs, query, vs.FREEZE, '' if args.no_prof else 'prof=1']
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


def table(results):
    head = ['state', 'fps', 'p50', 'p95', 'gpu ms'] + PASSES + ['draws']
    rows = ['| ' + ' | '.join(head) + ' |', '|' + '---|' * len(head)]
    for name, s in results.items():
        cells = [name, str(s['fps']), fmt(s.get('p50')), fmt(s['p95']), fmt(s['gpuMs'])]
        cells += [fmt(s['passes'].get(p)) for p in PASSES] + [str(s['draws'])]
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
    args = ap.parse_args()
    keep = [k for k in args.states.split(',') if k]
    states = [(n, q) for n, q in matrix() if not keep or any(k in n for k in keep)]
    httpd, base = vs.start_server()
    results = {}
    with sync_playwright() as p:
        browser = p.chromium.launch(headless=True, args=shlex.split(args.launch + (FLAT_OUT if args.flat_out else '')))
        gpu_page = browser.new_page()
        renderer = gpu_page.evaluate(GPU_JS)
        gpu_page.close()
        for name, query in states:
            results[name] = run_state(browser, base, query, args)
            print(f'{name}: gpu {fmt(results[name]["gpuMs"])} ms', flush=True)
        browser.close()
    httpd.shutdown()
    out = vs.STUDIES / '_shots'
    out.mkdir(exist_ok=True)
    (out / f'bench-{args.label}.json').write_text(json.dumps({'renderer': renderer, 'args': vars(args), 'results': results}, indent=1))
    md = f'renderer: {renderer}\n\n{table(results)}\n'
    (out / f'bench-{args.label}.md').write_text(md)
    print(md)


if __name__ == '__main__':
    main()
