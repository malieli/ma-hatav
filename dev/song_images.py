#!/usr/bin/env python3
"""Pictures for every song page (Mali, 9.12 — for Google Images and for sharing on WhatsApp / Facebook):
    beta/shirim/img/<id>.png        the sheet as it shows on the page (first key, short version) — Google Images
    beta/shirim/img/<id>-share.jpg  a 1200×630 card: רה דיאז · the title · the first line of music — og:image

    python3 dev/song_images.py            # only songs whose notes or texts changed (or have no pictures yet)
    python3 dev/song_images.py --all      # all of them again

Run it after song_pages.py, then song_pages.py once more (a page only links pictures that exist).
build_main copies beta/shirim/img → shirim/img, site_pages → /img on rediez.co.il.
"""
import sys, json, hashlib, threading, http.server, socketserver, functools
from pathlib import Path
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / 'beta' / 'shirim' / 'img'; OUT.mkdir(exist_ok=True)
STAMP = OUT / 'made.json'                     # which version of each song the pictures were made from
made = json.loads(STAMP.read_text()) if STAMP.exists() else {}
PORT = 8792

pages = sorted(p.parent.name for p in (ROOT / 'beta' / 'shirim').glob('*/index.html'))
def fingerprint(sid):
    t = (ROOT / 'beta' / 'shirim' / sid / 'index.html').read_text(encoding='utf-8')
    a = t.index('<h1>'); b = t.index('</h1>', a); c = t.index('<div class="sheet'); d = t.index('</div>\n', c)   # the title + the sheet as written
    return hashlib.sha1((t[a:b] + t[c:d]).encode()).hexdigest()[:12]
todo = [s for s in pages if '--all' in sys.argv or made.get(s) != fingerprint(s) or not (OUT / f'{s}.png').exists()]
if not todo: print('song pictures: all up to date'); sys.exit(0)

class H(http.server.SimpleHTTPRequestHandler):
    def __init__(self, *a, **k): super().__init__(*a, directory=str(ROOT), **k)
    def log_message(self, *a): pass
class S(socketserver.ThreadingMixIn, http.server.HTTPServer): daemon_threads = True; allow_reuse_address = True
srv = S(('localhost', PORT), H); threading.Thread(target=srv.serve_forever, daemon=True).start()

CARD = """(title)=>{
  const sys=document.querySelector('#sheet .kv:not([hidden]) .wide.nt .sys');if(!sys)return false;
  const c=document.createElement('div');c.id='shareCard';
  c.innerHTML=`<div class="sc-in"><div class="sc-top"><img src="${document.querySelector('.bar img')?.src||''}" alt=""><b>רה דיאז</b><span>מדברים מוזיקה</span></div>
    <h1>${title}</h1><p>תווים עם שם מתחת לכל תו · להאזנה, להדפסה ולנגינה</p><div class="sc-sheet"></div></div>`;
  c.querySelector('.sc-sheet').appendChild(sys.cloneNode(true));
  const st=document.createElement('style');st.textContent=`#shareCard{position:fixed;inset:0;z-index:99999;background:#f4f7fb;display:flex;align-items:center;justify-content:center;direction:rtl}
   #shareCard .sc-in{width:1110px;height:540px;background:#fff;border-radius:28px;box-shadow:0 6px 30px #1f234018;padding:34px 44px;box-sizing:border-box;display:flex;flex-direction:column;font-family:Rubik,system-ui,sans-serif;color:#1f2340}
   #shareCard .sc-top{display:flex;align-items:center;gap:10px;font-size:22px}#shareCard .sc-top img{width:44px;height:46px}#shareCard .sc-top span{opacity:.6;font-size:18px}
   #shareCard h1{font-size:60px;line-height:1.05;margin:26px 0 6px;font-weight:800}#shareCard p{font-size:24px;margin:0 0 18px;opacity:.7}
   #shareCard .sc-sheet{margin-top:auto}#shareCard .sc-sheet svg{width:100%;height:auto}`;
  document.head.appendChild(st);document.body.appendChild(c);return true}"""

with sync_playwright() as p:
    b = p.chromium.launch()
    for sid in todo:
        url = f'http://localhost:{PORT}/beta/shirim/{sid}/'
        pg = b.new_page(viewport={'width': 1100, 'height': 900}, device_scale_factor=1.5)
        pg.goto(url); pg.wait_for_timeout(900)
        pg.evaluate("document.getElementById('sheet').classList.remove('mono','nonames')")   # the picture always has colours + note names (also for advanced songs)
        el = pg.query_selector('#sheet .kv:not([hidden]) .wide.nt')
        if not el: print('  ! no sheet:', sid); pg.close(); continue
        el.screenshot(path=str(OUT / f'{sid}.png'))
        title = pg.evaluate("document.querySelector('main h1').textContent.replace(/\\s*–\\s*תווים.*$/,'')"); pg.close()
        pg = b.new_page(viewport={'width': 1200, 'height': 630}, device_scale_factor=1)   # the share card: exactly 1200×630
        pg.goto(url); pg.wait_for_timeout(900)
        if pg.evaluate(CARD, title):
            pg.wait_for_timeout(300)
            pg.screenshot(path=str(OUT / f'{sid}-share.jpg'), type='jpeg', quality=86)
        pg.close(); made[sid] = fingerprint(sid)
        print('  picture:', sid)
    b.close()
srv.shutdown()
STAMP.write_text(json.dumps(made, indent=1, sort_keys=True))
print(f'song pictures: {len(todo)} made → beta/shirim/img/')
