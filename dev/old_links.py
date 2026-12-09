#!/usr/bin/env python3
"""Keeps the old Re Diez (WordPress, until ~2021) addresses alive on the new site, so links from other sites and Google still land somewhere.

Run after site_pages.py:   python3 dev/old_links.py ../malieli.github.io
- Song PDFs: the old sheet PDFs lived at /wp-content/uploads/<yyyy>/<mm>/<name>.pdf. A file address can't redirect on GitHub Pages,
  so each one gets a fresh PDF printed from the new song page (same address, the new sheet). Old lyrics PDFs are NOT re-published
  (e.g. חנוכה חנוכה had Kipnis' words, which are protected).
- Old page addresses (WordPress /<slug>/) -> small redirect pages, listed in PAGES.
The old site's full list of pages/files: the WordPress backup on Mali's PC (Desktop\\רה דיאז\\c295263_wp_rediez.sql).
"""
import sys, os, pathlib, subprocess, time, asyncio, shutil

SITE = pathlib.Path(sys.argv[1] if len(sys.argv) > 1 else '../malieli.github.io').resolve()
DOM = 'https://rediez.co.il/'
PDFS = {   # old PDF address -> new song page
    'wp-content/uploads/2012/11/מעוז-צור-תווים.pdf': 'maoz-tzur',
    'wp-content/uploads/2012/11/חנוכה-תווים-לילדים.pdf': 'hanukkah-hanukkah',
    'wp-content/uploads/2011/11/משנכנס-אדר.pdf': 'mishenichnas-adar',
    'wp-content/uploads/2020/12/הנרות-הללו-תווים.pdf': 'hanerot-halalu',
}
PAGES = {  # old page slug -> new address (add more when Mali decides where the old articles go)
}

def redirect(to):
    return (f'<!doctype html><html lang="he"><head><meta charset="utf-8"><meta name="robots" content="noindex">'
            f'<link rel="canonical" href="{DOM}{to.lstrip("/")}"><meta http-equiv="refresh" content="0;url={to}">'
            f'<script>location.replace("{to}")</script></head><body><a href="{to}">{DOM}{to.lstrip("/")}</a></body></html>\n')

for slug, to in PAGES.items():
    os.makedirs(SITE / slug, exist_ok=True)
    (SITE / slug / 'index.html').write_text(redirect(to), encoding='utf-8')

async def pdfs():
    from playwright.async_api import async_playwright
    tmp = pathlib.Path('/tmp/rediez_site'); subprocess.run(['rm', '-rf', str(tmp)]); tmp.mkdir()
    subprocess.run(f'cp -r "{SITE}"/* {tmp}/ && cp -r "{pathlib.Path(__file__).resolve().parent.parent}" {tmp}/ma-hatav', shell=True, check=True)
    srv = subprocess.Popen([sys.executable, '-m', 'http.server', '8797'], cwd=tmp, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(1)
    try:
        async with async_playwright() as p:
            b = await p.chromium.launch(); pg = await b.new_page()
            for path, sid in PDFS.items():
                await pg.goto(f'http://localhost:8797/{sid}.html'); await pg.wait_for_timeout(1200)
                await pg.emulate_media(media='print')
                out = SITE / path; out.parent.mkdir(parents=True, exist_ok=True)
                await pg.pdf(path=str(out), format='A4', print_background=True)
                print('pdf', path, '<-', sid)
            await b.close()
    finally:
        srv.terminate()
if all((SITE / 'pdf' / f'{sid}.pdf').exists() for sid in PDFS.values()):   # 9.12: the songs' own PDFs (no colours, Mali) — same file at the old address
    for path, sid in PDFS.items():
        out = SITE / path; out.parent.mkdir(parents=True, exist_ok=True); shutil.copy(SITE / 'pdf' / f'{sid}.pdf', out); print('pdf', path, '<-', sid)
else:
    asyncio.run(pdfs())
