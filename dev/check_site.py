#!/usr/bin/env python3
"""Site tester — checks that the game and the song pages still work, before and after every build.

    python3 dev/check_site.py beta            # the beta: game + every song page + the list / level / contact pages
    python3 dev/check_site.py main            # the production game + its song pages (after build_main --approved)
    python3 dev/check_site.py site            # rediez.co.il as written in ../malieli.github.io (after site_pages.py)
    python3 dev/check_site.py all             # all three
    every run also checks accessibility (axe-core, WCAG 2.1 A + AA) on every page — add --no-a11y to skip it
    add --quick → only the game + 3 song pages + the list page (for a fast look while working)
    add --changed → beta only: just the pages touched since the last push (Mali 10.12, to save time) —
        a song page whose files changed, list pages that changed, the game; if code shared by every song page
        changed (song.js / song.css / list.js / game.js …), a sample of 5 different kinds of song page.
        The pre-push hook uses it. The FULL run (no flag) is still a must before every production build.

Each page is opened in headless Chrome at desktop size (1280px) and phone size (393px) and checked for:
  JavaScript errors · files that don't load (404) · a title, a description and one <h1> ·
  no sideways scrolling on the phone · song pages: the sheet has notes, listening starts and stops,
  every key tab and the short/full version switch change the sheet · links inside the site lead somewhere.
Exit code 0 = all fine, 1 = something is broken (the list is printed). Nothing is changed in the repos.
"""
import sys, os, re, json, threading, functools, http.server, socketserver, urllib.parse
from pathlib import Path
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parent.parent          # the ma-hatav repo
SITE = ROOT.parent / 'malieli.github.io'                # the rediez.co.il repo, next to it
AXE = ROOT / 'dev' / 'vendor' / 'axe.min.js'
PORT = 8791
args = [a for a in sys.argv[1:] if not a.startswith('--')]
A11Y, QUICK, CHANGED = '--no-a11y' not in sys.argv, '--quick' in sys.argv, '--changed' in sys.argv   # the accessibility check runs every time (Mali, 9.12); --no-a11y skips it
which = args[0] if args else 'beta'
targets = ['beta', 'main', 'site'] if which == 'all' else [which]

# ---- one local server: the site repo at /, the game repo at /ma-hatav/ (as on rediez.co.il) ----
class H(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
    def translate_path(self, path):
        p = urllib.parse.unquote(urllib.parse.urlsplit(path).path)
        base, rest = (ROOT, p[len('/ma-hatav'):]) if p == '/ma-hatav' or p.startswith('/ma-hatav/') else (SITE, p)
        f = base / rest.lstrip('/')
        if f.is_dir(): f = f / 'index.html'
        elif not f.exists() and Path(str(f) + '.html').exists(): f = Path(str(f) + '.html')   # GitHub Pages serves /id as /id.html
        return str(f)
class S(socketserver.ThreadingMixIn, http.server.HTTPServer): daemon_threads = True; allow_reuse_address = True

def pages(t):
    """the pages of one target, as paths on the local server"""
    if t == 'beta':
        d = ROOT / 'beta' / 'shirim'
        songs = sorted(p.parent.name for p in d.glob('*/index.html') if '<script>const PAGE=' in p.read_text(encoding='utf-8'))   # not sheli/ (התווים שלי): it has no song of its own, it is checked as a list page
        lists = ['/ma-hatav/beta/shirim/'] + [f'/ma-hatav/beta/shirim/{n}' for n in ('beginners.html', 'intermediate.html', 'advanced.html', 'contact.html', 'access.html', 'terms.html', 'privacy.html', 'kriat-tavim.html', 'blank.html', 'halilit.html') if (d / n).exists()] + [f'/ma-hatav/beta/shirim/{f.name}' for f in sorted(d.glob('hag-*.html'))]+ (['/ma-hatav/beta/shirim/sheli/'] if (d / 'sheli' / 'index.html').exists() else [])   # holiday pages (9.12)
        return '/ma-hatav/beta/', [f'/ma-hatav/beta/shirim/{s}/' for s in songs], lists
    if t == 'main':
        d = ROOT / 'shirim'
        songs = sorted(p.parent.name for p in d.glob('*/index.html') if '<script>const PAGE=' in p.read_text(encoding='utf-8'))
        lists = [f'/ma-hatav/shirim/{n}' for n in ('', 'beginners.html', 'intermediate.html', 'advanced.html', 'contact.html', 'access.html', 'terms.html', 'privacy.html', 'kriat-tavim.html', 'blank.html') if (d / (n or 'index.html')).exists() and 'http-equiv="refresh"' not in (d / (n or 'index.html')).read_text(encoding='utf-8')]
        return '/ma-hatav/', [f'/ma-hatav/shirim/{s}/' for s in songs], lists   # after site_pages these are redirects to rediez.co.il — then only the game is left here
    # site: every page in the sitemap
    sm = (SITE / 'sitemap.xml').read_text(encoding='utf-8')
    urls = [urllib.parse.urlsplit(u).path for u in re.findall(r'<loc>([^<]+)</loc>', sm)]
    songs = [u for u in urls if (SITE / (urllib.parse.unquote(u).strip('/') + '.html')).exists() and 'const PAGE=' in (SITE / (urllib.parse.unquote(u).strip('/') + '.html')).read_text(encoding='utf-8')]
    lists = [u for u in urls if u not in songs and u != '/ma-hatav/']   # the game is checked as the game
    contact = '/' + urllib.parse.quote('צור-קשר')
    if contact not in lists and (SITE / 'צור-קשר.html').exists(): lists.append(contact)
    acc = '/' + urllib.parse.quote('הצהרת-נגישות')
    if acc not in lists and (SITE / 'הצהרת-נגישות.html').exists(): lists.append(acc)
    return '/ma-hatav/', songs, lists


# ---- --changed: which beta pages did this work touch? (Mali 10.12) ----
SAMPLE = ['happy-birthday', 'maoz-tzur', 'morning-mood', 'largo-new-world', 'gymnopedie-1']   # beginner · repeats + keys · short/full · meter change + fermata · piano (two staves)
SHARED = ('beta/shirim/song.js', 'beta/shirim/song.css', 'beta/shirim/list.js', 'beta/game.js', 'beta/style.css', 'beta/songs.js')
def changed_files():
    """files changed since the last push (origin/main), committed or not, + new files"""
    import subprocess
    run = lambda *c: subprocess.run(['git', '-C', str(ROOT), *c], capture_output=True, text=True).stdout.split('\n')
    base = 'origin/main' if run('rev-parse', '--verify', '-q', 'origin/main')[0] else 'HEAD'
    f = run('diff', '--name-only', base) + run('ls-files', '--others', '--exclude-standard')
    return sorted({x for x in f if x})
def pick_changed(songs, lists):
    files = changed_files(); d = 'beta/shirim/'
    ids = {s.rstrip('/').split('/')[-1]: s for s in songs}
    mine = set()
    for f in files:
        if not f.startswith(d): continue
        rest = f[len(d):]
        first = rest.split('/')[0]
        if first in ids: mine.add(first)                                     # beta/shirim/<id>/index.html
        elif first in ('sheets', 'pdf', 'img'):                              # sheets/<id>.html, <id>-z.html, pdf/<id>.pdf, img/<id>.png
            stem = rest.split('/')[-1].split('.')[0]
            for i in ids:
                if stem == i or stem.startswith(i + '-'): mine.add(i)
    shared = [f for f in files if f in SHARED]
    if shared: mine |= {i for i in SAMPLE if i in ids}
    lst = [l for l in lists if any(f == d + ((lambda x: x + 'index.html' if not x or x.endswith('/') else x)(l.split('/shirim/')[-1])) for f in files)]
    if shared and lists[0] not in lst: lst.insert(0, lists[0])                # shared code → the list page too
    print(f"--changed: {len(files)} files changed → {len(mine)} song pages{' (sample: shared code changed)' if shared else ''}, {len(lst)} list pages, the game")
    return [ids[i] for i in sorted(mine)], lst

problems = []
def bad(where, what): problems.append(f'{where}: {what}')

def check_page(ctx, url, kind, phone):
    pg = ctx.new_page(); errs, missing = [], []
    pg.on('pageerror', lambda e: errs.append(str(e).split('\n')[0]))
    pg.on('console', lambda m: m.type == 'error' and 'Failed to load resource' not in m.text and errs.append('console: ' + m.text[:160]))
    def resp(r):
        u = urllib.parse.urlsplit(r.url)
        if u.hostname in ('localhost', '127.0.0.1') and r.status >= 400: missing.append(f'{r.status} {urllib.parse.unquote(u.path)}')
    pg.on('response', resp)
    full = f'http://localhost:{PORT}{url}'
    where = urllib.parse.unquote(url) + (' [phone]' if phone else '')
    try:
        pg.goto(full, wait_until='load', timeout=30000); pg.wait_for_timeout(900)
    except Exception as e:
        bad(where, f'did not open ({e.__class__.__name__})'); pg.close(); return []
    info = pg.evaluate("""()=>({title:document.title,desc:(document.querySelector('meta[name=description]')||{}).content||'',
        h1:document.querySelectorAll('h1').length,lang:document.documentElement.lang,
        sw:document.scrollingElement.scrollWidth,vw:innerWidth,
        links:[...document.querySelectorAll('a[href]')].map(a=>a.getAttribute('href'))})""")
    if kind != 'game':
        if not info['title'].strip(): bad(where, 'no <title>')
        if not info['desc'].strip(): bad(where, 'no meta description')
        if info['h1'] != 1: bad(where, f"{info['h1']} <h1> headings (should be 1)")
    if info['lang'] != 'he': bad(where, f"<html lang> is '{info['lang']}'")
    if phone and info['sw'] > info['vw'] + 1: bad(where, f"scrolls sideways on the phone ({info['sw']}px wide)")
    if kind == 'song':
        n = pg.evaluate("(()=>{const v=document.querySelector('#sheet .kv:not([hidden])');return v?v.querySelectorAll('.nh').length:0})()")
        if n == 0: bad(where, 'the sheet shows no notes')
        try:
            ln = pg.evaluate('NOTES.length')
            if not ln: bad(where, 'no notes to play')
            if not phone:
                tg = 'marks' if pg.query_selector('main.pno') else 'mono'   # piano pages hide the colour toggle; they have 'סימני ביצוע' (10.12)
                pg.focus('#'+tg); was = pg.evaluate("t=>document.getElementById(t).checked", tg); pg.keyboard.press('Space'); pg.wait_for_timeout(200)   # keyboard: Space presses a toggle, it doesn't start the tune
                if pg.evaluate("t=>document.getElementById(t).checked", tg) == was or pg.evaluate('playing'): bad(where, 'Space on a toggle did not press it (or started the tune)')
                pg.evaluate("([t,w])=>{const c=document.getElementById(t);if(c.checked!==w){c.checked=w;c.dispatchEvent(new Event('change'))}}", [tg, was])   # put it back (the input itself is hidden behind its drawn toggle)
                pg.click('#listen')
                try: pg.wait_for_function('playing', timeout=5000)
                except Exception: bad(where, 'listening did not start')
                pg.click('#ps'); pg.wait_for_timeout(200)
                if pg.evaluate('playing'): bad(where, 'stop did not stop')
                for k in pg.evaluate("[...document.querySelectorAll('.ktabs button[data-k]')].map(b=>b.dataset.k)")[1:]:
                    pg.click(f'.ktabs button[data-k="{k}"]'); pg.wait_for_timeout(500)
                    if not pg.evaluate("(()=>{const v=document.querySelector('#sheet .kv:not([hidden])');return v&&v.querySelectorAll('.nh').length>0})()"): bad(where, f'key {k}: empty sheet')
                if pg.query_selector('.vtabs:not(.htabs) button'):
                    pg.click('.vtabs button[data-v=""]'); pg.wait_for_timeout(500); a = pg.evaluate('NOTES.length')
                    pg.click('.vtabs button[data-v="s"]'); pg.wait_for_timeout(500); b = pg.evaluate('NOTES.length')
                    if not a > b: bad(where, f'short/full switch: full {a} notes, short {b}')
                if pg.query_selector('.htabs button') and pg.is_visible('.htabs button[data-h="2"]'):   # two hands (Mali 11.12, minuet): the piano view shows, listens, and goes back
                    pg.click('.htabs button[data-h="2"]'); pg.wait_for_timeout(700)
                    if not pg.evaluate("(()=>{const v=document.querySelector('#sheet .kv:not([hidden])');return !!(v&&v.dataset.k==='2h'&&v.querySelectorAll('rect.on').length&&PAGE.pn)})()"): bad(where, 'two hands: piano sheet not shown')
                    pg.click('#listen'); pg.wait_for_timeout(1500)
                    if not pg.evaluate('playing'): bad(where, 'two hands: listening did not start')
                    pg.click('#ps'); pg.wait_for_timeout(200)
                    pg.click('.htabs button[data-h=""]'); pg.wait_for_timeout(500)
                    if pg.evaluate('!!PAGE.pn'): bad(where, 'two hands: did not go back to the melody')
        except Exception as e: bad(where, f'player check failed ({str(e).splitlines()[0][:120]})')
    if kind == 'song' and not phone and pg.query_selector('#playGame'):   # the game opens over the page (keyboard: focus moves in, Escape closes, focus comes back)
        try:
            pg.focus('#playGame'); pg.keyboard.press('Enter'); pg.wait_for_timeout(1500)
            if pg.evaluate("document.getElementById('game').hidden"): bad(where, 'the game did not open')
            elif pg.evaluate("document.activeElement.id") != 'closeGame': bad(where, 'focus did not move into the game window')
            fr = pg.frame_locator('#gameFrame'); 
            if not pg.evaluate("!!document.getElementById('gameFrame').contentWindow.tavli"): bad(where, 'the game inside the page did not load')
            pg.keyboard.press('Escape'); pg.wait_for_timeout(300)
            if not pg.evaluate("document.getElementById('game').hidden") or pg.evaluate("document.activeElement.id") != 'playGame': bad(where, 'Escape did not close the game / bring focus back')
        except Exception as e: bad(where, f'game window check failed ({str(e).splitlines()[0][:120]})')
    if kind == 'game':
        if not pg.evaluate('!!(window.tavli&&tavli.songs.length)'): bad(where, 'the game did not load its songs')
    errs_before_axe = list(errs)   # axe itself fetches the page's style files (a font from Google is refused here) — those aren't page errors
    if A11Y and not phone:
        pg.add_script_tag(path=str(AXE))
        res = pg.evaluate("axe.run(document,{runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21a','wcag21aa']}}).then(r=>r.violations.map(v=>({id:v.id,impact:v.impact,n:v.nodes.length,help:v.help,t:v.nodes.slice(0,2).map(n=>n.target.join(' '))})))")
        for v in res: bad(where, f"a11y {v['impact']}: {v['id']} ×{v['n']} – {v['help']} {v['t']}")
    for e in dict.fromkeys(errs_before_axe): bad(where, 'JS error: ' + e)
    for m in dict.fromkeys(missing): bad(where, 'did not load: ' + m)
    pg.close()
    return [l for l in info['links'] if l]

def link_ok(base, href):
    u = urllib.parse.urlsplit(urllib.parse.urljoin(base, href))
    if u.scheme not in ('http', 'https', '') or (u.hostname and u.hostname not in ('localhost', '127.0.0.1')): return True
    p = urllib.parse.unquote(u.path)
    f = Path(H.translate_path(H, p))
    return f.exists()

srv = S(('localhost', PORT), H); threading.Thread(target=srv.serve_forever, daemon=True).start()
try:
    with sync_playwright() as p:
        b = p.chromium.launch()
        for t in targets:
            game, songs, lists = pages(t)
            if QUICK: songs = songs[:3]; lists = lists[:1]
            elif CHANGED and t == 'beta': songs, lists = pick_changed(songs, lists)
            todo = [(game, 'game')] + [(s, 'song') for s in songs] + [(l, 'list') for l in lists]
            before = len(problems); seen = set(); nlinks = 0
            for phone in (False, True):
                ctx = b.new_context(viewport={'width': 393, 'height': 852} if phone else {'width': 1280, 'height': 900})
                for url, kind in todo:
                    for l in check_page(ctx, url, kind, phone):
                        key = urllib.parse.urljoin(f'http://localhost:{PORT}{url}', l)
                        if key in seen: continue
                        seen.add(key); nlinks += 1
                        if not link_ok(f'http://localhost:{PORT}{url}', l): bad(urllib.parse.unquote(url), f'broken link → {urllib.parse.unquote(l)}')
                ctx.close()
            print(f'{t}: {len(todo)} pages × 2 sizes, {nlinks} links — {"OK" if len(problems)==before else f"{len(problems)-before} problems"}')
        b.close()
finally:
    srv.shutdown()
for x in problems: print('  ✗', x)
sys.exit(1 if problems else 0)
