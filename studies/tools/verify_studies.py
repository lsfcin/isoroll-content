"""Playwright verification + screenshot capture for Study #1 (illustrative) and Study #2 (toon).

Needs the isoroll dist server serving /studies/ (see studies/CONTEXT.md).
STUDIES_BASE overrides the server origin (default http://localhost:8765).
Screenshots go to studies/_shots/ (gitignored).
"""
import os
from pathlib import Path
from playwright.sync_api import sync_playwright

OUT = Path(__file__).resolve().parent.parent / '_shots'
OUT.mkdir(exist_ok=True)
ORIGIN = os.environ.get('STUDIES_BASE', 'http://localhost:8765').rstrip('/')
BASE = f'{ORIGIN}/studies/study-toon.html'
BASE_ILLUS = f'{ORIGIN}/studies/study-illustrative.html'

SHOTS = [
    ('study-2p2c-orbitals-s1-pc.png', 'preset=orbitals&stage=s1&actor=glb&patrol=0&dock=1', (1280, 800), 1100),
    ('study-2p2c-orbitals-walk-closeup.png', 'preset=orbitals&stage=s1&actor=glb&patrol=1&zoom=1.65&dock=0&guardian=0', (1280, 800), 1100),
    ('study-2p2c-orbitals-nm-off.png', 'preset=orbitals&stage=s1&actor=glb&patrol=0&normalMap=0&dock=0', (1280, 800), 900),
    ('study-2p2c-orbitals-mobile.png', 'preset=orbitals&stage=s1&actor=glb&patrol=0&dock=0', (390, 844), 900),
    ('study-2p2c-hades-s1-pc.png', 'preset=hades&stage=s1&actor=glb&patrol=0&dock=1&fire=1', (1280, 800), 1100),
    ('study-2p2c-hades-walk-closeup.png', 'preset=hades&stage=s1&actor=glb&patrol=1&zoom=1.70&dock=0&guardian=0', (1280, 800), 1100),
    ('study-2p2c-hades-nm-off.png', 'preset=hades&stage=s1&actor=glb&patrol=0&normalMap=0&dock=0', (1280, 800), 900),
    ('study-2p2c-hades-s0-pc.png', 'preset=hades&stage=s0&actor=glb&patrol=0&dock=0', (1280, 800), 900),
    ('study-2p2c-hades-mobile.png', 'preset=hades&stage=s1&actor=glb&patrol=0&dock=0', (390, 844), 900),
    ('study-2p2c-frieren-s1-pc.png', 'preset=frieren&stage=s1&actor=glb&patrol=0&dock=1', (1280, 800), 1000),
    ('study-2p2c-frieren-walk-closeup.png', 'preset=frieren&stage=s1&actor=glb&patrol=1&zoom=1.80&view=S&dock=0&guardian=0', (1280, 800), 1100),
    ('study-2p2c-frieren-spell.png', 'preset=frieren&stage=s1&actor=glb&patrol=0&fire=1&zoom=1.45&dock=0', (1280, 800), 900),
    ('study-2p2c-frieren-nm-off.png', 'preset=frieren&stage=s1&actor=glb&patrol=0&normalMap=0&dock=0', (1280, 800), 900),
    ('study-2p2c-frieren-nw.png', 'preset=frieren&stage=s1&actor=glb&patrol=0&view=NW&dock=0', (1280, 800), 900),
    ('study-2p2c-frieren-top.png', 'preset=frieren&stage=s1&actor=glb&patrol=0&view=TOP&dock=0', (1280, 800), 900),
    ('study-2p2c-frieren-mobile.png', 'preset=frieren&stage=s1&actor=glb&patrol=0&dock=0', (390, 844), 900),
    ('study-1-illustrative-pc.png', '', (1280, 800), 1500, BASE_ILLUS),
    ('study-1-illustrative-mobile.png', '', (390, 844), 1500, BASE_ILLUS),
]

errors = []
with sync_playwright() as p:
    browser = p.chromium.launch(
        headless=True,
        args=['--use-gl=angle', '--use-angle=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'],
    )
    for fname, qs, (vw, vh), wait_ms, *base in SHOTS:
        page = browser.new_page(viewport={'width': vw, 'height': vh})
        page_errs = []
        page.on('pageerror', lambda e, f=fname: page_errs.append(f'PAGEERR {f}: {e}'))
        page.on('console', lambda m, f=fname: page_errs.append(f'CONSOLE_{m.type} {f}: {m.text}') if m.type == 'error' else None)
        page.on('response', lambda r, f=fname: page_errs.append(f'HTTP_{r.status} {f}: {r.url}') if r.status >= 400 else None)

        page.goto(f'{(base or [BASE])[0]}?{qs}', wait_until='networkidle')
        page.wait_for_timeout(wait_ms)
        tel = page.locator('#telemetry').inner_text()
        page.screenshot(path=str(OUT / fname))
        print(f'{fname:40s} | {tel:34s} | errs={len(page_errs)}')
        errors.extend(page_errs)
        page.close()
    browser.close()

if errors:
    print('ERRORS DETECTED:')
    for e in errors:
        print(' ', e)
    raise SystemExit(1)
print('ALL SHOTS CLEAN (0 errors)')
