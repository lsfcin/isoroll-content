"""Playwright verifier for Study #1 (illustrative) and Study #2 (toon): errors, golden images, draw budget.

Starts its own static server rooted at studies/ (STUDIES_BASE=http://host:port/prefix overrides it).
Every shot renders frozen (freeze=1.5), waits for window.__studyReady, compares the canvas (half size)
with golden/<name>.png and the draw count with golden/budget.json. `--update` rewrites both.
STUDIES_EXTRA_QS=outline=off appends params to every shot (negative test). STUDIES_EXACT=1 fails on any differing pixel.
STUDIES_DRAW_SLACK=<n> lets a shot draw n more than its budget (a lever's own extra passes under an A/B param).
Debug captures go to _shots/.
"""
import json
import os
import sys

from pathlib import Path

from playwright.sync_api import sync_playwright
from PIL import Image

sys.path.insert(0, str(Path(__file__).resolve().parent))  # python -I drops the script dir
import verify_shots as vs  # noqa: E402

UPDATE = '--update' in sys.argv
DRAW_SLACK = int(os.environ.get('STUDIES_DRAW_SLACK', '0'))  # extra draws a lever's own passes may add (A/B params only)
BUDGET_FILE = vs.GOLDEN / 'budget.json'
OUT = vs.STUDIES / '_shots'
ARGS = ['--use-gl=angle', '--use-angle=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist']


def run_shot(browser, base, name, page_file, qs, viewport, extra):
    """Open one shot; returns (image, stats, errors)."""
    errs = []
    page = browser.new_page(viewport={'width': viewport[0], 'height': viewport[1]})
    page.on('pageerror', lambda e: errs.append(f'PAGEERR: {e}'))
    page.on('console', lambda m: errs.append(f'CONSOLE_{m.type}: {m.text}')
            if m.type == 'error' and not vs.is_local_only(m.location.get('url', '')) else None)
    page.on('response', lambda r: errs.append(f'HTTP_{r.status}: {r.url}')
            if r.status >= 400 and not vs.is_local_only(r.url) else None)
    query = '&'.join(p for p in (qs, vs.FREEZE, extra) if p)
    page.goto(f'{base}/{page_file}?{query}', wait_until='networkidle')
    page.wait_for_function('window.__studyReady === true', timeout=60000)
    page.wait_for_timeout(300)
    img = vs.capture(page)
    stats = page.evaluate('window.__studyStats')
    page.close()
    return img, stats, errs


def main():
    budgets = {} if UPDATE or not BUDGET_FILE.exists() else json.loads(BUDGET_FILE.read_text())
    new_budgets, failed = {}, []
    extra = os.environ.get('STUDIES_EXTRA_QS', '')
    httpd = None
    if os.environ.get('STUDIES_BASE'):
        base = os.environ['STUDIES_BASE'].rstrip('/') + '/studies'
    else:
        httpd, base = vs.start_server()
    vs.GOLDEN.mkdir(exist_ok=True)
    OUT.mkdir(exist_ok=True)
    with sync_playwright() as p:
        browser = p.chromium.launch(headless=True, args=ARGS)
        for name, page_file, qs, viewport in vs.SHOTS:
            img, stats, errs = run_shot(browser, base, name, page_file, qs, viewport, extra)
            img.save(OUT / f'{name}.png')
            draws, gpu = stats['draws'], stats['gpuMs']
            new_budgets[name] = draws
            gpu_txt = 'n/a' if gpu is None else f'{gpu:.1f}ms'
            golden_path = vs.GOLDEN / f'{name}.png'
            problems = list(errs)
            if UPDATE:
                img.save(golden_path, optimize=True)
                mean = frac = 0.0
            elif not golden_path.exists():
                mean, frac = 255.0, 1.0
                problems.append('no golden (run with --update)')
            else:
                mean, frac = vs.diff_stats(img, Image.open(golden_path).convert('RGB'))
                if not vs.within_tolerance(mean, frac):
                    problems.append('visual diff over tolerance')
            budget = budgets.get(name, draws if UPDATE else None)
            if budget is None:
                problems.append('no draw budget')
            elif draws > budget + DRAW_SLACK:
                problems.append('draws over budget')
            verdict = 'FAIL' if problems else 'OK'
            print(f'{name} | draws {draws} (budget {budget}) | gpu {gpu_txt} | diff mean {mean:.3f} frac {frac:.4f} | {verdict}')
            for pr in problems:
                print(f'    - {pr}')
            if problems:
                failed.append(name)
        browser.close()
    if httpd:
        httpd.shutdown()
    if UPDATE:
        BUDGET_FILE.write_text(json.dumps(new_budgets, indent=2, sort_keys=True) + '\n')
    total = len(vs.SHOTS)
    print(f'{"UPDATED" if UPDATE else "SUMMARY"}: {total - len(failed)}/{total} shots OK'
          + (f' | FAILED: {", ".join(failed)}' if failed else ''))
    sys.exit(1 if failed else 0)


if __name__ == '__main__':
    main()
