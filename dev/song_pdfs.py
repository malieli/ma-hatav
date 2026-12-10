#!/usr/bin/env python3
"""A PDF to download for every song page (Mali 9.12, beta, switch `pdf`).
Run after song_pages.py:  python3 dev/song_pdfs.py [--all]
Prints each beta song page (as it opens: first key, short version, colours + names as the page sets them) to beta/shirim/pdf/<id>.pdf, A4,
with the print-only brand line (logo + rediez.co.il/<id>). Only songs whose page changed are printed again (pdf/made.json keeps a fingerprint
of each page's music), so unchanged PDFs stay byte-for-byte the same in git. --all prints every song."""
import asyncio, hashlib, json, pathlib, re, subprocess, sys, time
FOOT=('<div style="width:100%;font-family:Rubik,Arial,sans-serif;font-size:9px;color:#1f2340a0;padding:0 12mm;display:flex;justify-content:space-between;direction:rtl">'
      '<span>רה דיאז – מדברים מוזיקה · rediez.co.il</span><span>עמוד <span class="pageNumber"></span> מתוך <span class="totalPages"></span></span></div>')
ROOT = pathlib.Path(__file__).resolve().parent.parent
OUT = ROOT / 'beta/shirim/pdf'; OUT.mkdir(exist_ok=True)
MADE = OUT / 'made.json'
made = json.loads(MADE.read_text()) if MADE.exists() and '--all' not in sys.argv else {}
pages = sorted(p.parent.name for p in (ROOT / 'beta/shirim').glob('*/index.html') if p.parent.name not in ('pdf', 'sheets', 'img'))
def mark(sid):   # what decides the PDF: the page minus its links to the shared files (their ?v= changes on every build)
    t = (ROOT / f'beta/shirim/{sid}/index.html').read_text(encoding='utf-8')
    t = re.sub(r'\?v=[0-9a-f]+', '', t)
    css = (ROOT / 'beta/shirim/song.css').read_text(encoding='utf-8') + 'mono-v1'   # bump when the printing itself changes
    return hashlib.md5((t + css).encode()).hexdigest()
todo = [s for s in pages if made.get(s) != mark(s) or not (OUT / f'{s}.pdf').exists()]
for f in OUT.glob('*.pdf'):   # a song that has no page any more
    if f.stem not in pages: f.unlink(); made.pop(f.stem, None)
async def run():
    from playwright.async_api import async_playwright
    srv = subprocess.Popen([sys.executable, '-m', 'http.server', '8798'], cwd=ROOT, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(1)
    try:
        async with async_playwright() as p:
            b = await p.chromium.launch(); pg = await b.new_page(viewport={'width': 1100, 'height': 1400})
            for sid in todo:
                await pg.goto(f'http://localhost:8798/beta/shirim/{sid}/'); await pg.wait_for_timeout(900)
                # no colours on paper (Mali 9.12): dark note heads + names, the level label and the logo in grey too
                await pg.evaluate("for(const id of['mono']){const c=document.getElementById(id);if(c&&c.checked){c.checked=false;c.dispatchEvent(new Event('change'))}}")
                await pg.add_style_tag(content='.lvl{background:none!important;color:#1f2340!important;box-shadow:inset 0 0 0 1px #1f234040}.pbrand img{filter:grayscale(1)}')
                await pg.emulate_media(media='print')
                await pg.pdf(path=str(OUT / f'{sid}.pdf'), format='A4', print_background=True, margin={'top': '12mm', 'bottom': '14mm', 'left': '12mm', 'right': '12mm'},
                             display_header_footer=True, header_template='<span></span>', footer_template=FOOT)   # a small stamp on every page: רה דיאז + page number (Mali 10.12)
                made[sid] = mark(sid); print('pdf', sid, (OUT / f'{sid}.pdf').stat().st_size // 1024, 'KB')
            await b.close()
    finally:
        srv.terminate()
if todo: asyncio.run(run())
MADE.write_text(json.dumps(made, indent=0, sort_keys=True))
print(len(todo), 'printed,', len(pages) - len(todo), 'unchanged')
