import json
#!/usr/bin/env python3
"""Publishes the Re Diez site pages (repo malieli.github.io = rediez.co.il) from the production song pages.

Run after build_main.py --approved (which writes shirim/ here):
    python3 dev/site_pages.py ../malieli.github.io
It writes, in the site repo:
    index.html      = the songs list + a card for the game   -> rediez.co.il/
    <song-id>.html  = one page per song                       -> rediez.co.il/<song-id>  (short, no folders - Mali, 6.12)
    תווים/index.html = redirect to / (the old Re Diez list address that ranked well)
    sitemap.xml, robots.txt
and replaces shirim/ here with small redirects to the new addresses.
Then commit + push both repos.
"""
from urllib.parse import quote
import re, sys, os, glob, shutil, pathlib

ROOT = pathlib.Path(__file__).resolve().parent.parent
LEARN = 'קריאת-תווים'   # the קריאת תווים guide: the OLD Re Diez address (2011 post, slug קריאת-תווים) — Mali 11.12
BLANK, OLDUP = 'דפי_תווים', 'wp-content/uploads/2012/08/'   # blank sheet-music page: the OLD Re Diez address (2012 post) + its PDFs' old folder (Mali 11.12: keep the old links)
SITE = pathlib.Path(sys.argv[1] if len(sys.argv) > 1 else ROOT.parent / 'malieli.github.io')
DOM = 'https://rediez.co.il/'
assert (SITE / 'CNAME').read_text().strip() == 'rediez.co.il', 'not the site repo'

def rep(t, a, b, c=1):
    n = t.count(a); assert n == c, (a[:60], n); return t.replace(a, b)

def common(t):
    t = rep(t, '<meta name="robots" content="noindex">\n', '')   # the domain is live: Google may read these pages
    t = t.replace('src="../../logo-clef.png"', 'src="/logo-clef.png"').replace('src="../logo-clef.png"', 'src="/logo-clef.png"')
    t = re.sub(r'href="(?:\.\./)+(favicon-clef-32\.png|apple-touch-icon-clef\.png)"', r'href="/\1"', t)
    assert t.count('</head>') == 1
    t = t.replace('</head>', '<script data-goatcounter="https://mali.goatcounter.com/count" async src="https://gc.zgo.at/count.js"></script>\n</head>')   # visit statistics (GoatCounter, Mali's account 'mali', 8.12)
    return t

ids = sorted(os.path.basename(os.path.dirname(p)) for p in glob.glob(str(ROOT / 'shirim/*/index.html')))
assert ids, 'run build_main.py first'

# ---- one page per song: /<id> ----
shutil.copy(ROOT / 'shirim/list.js', SITE / 'list.js')   # shared by the song pages: the list of songs + the side list
for f in ('song.js', 'song.css'): shutil.copy(ROOT / 'shirim' / f, SITE / f)   # style + code shared by every song page
shutil.rmtree(SITE / 'sheets', ignore_errors=True); shutil.copytree(ROOT / 'shirim/sheets', SITE / 'sheets')   # other keys + guitar tab, loaded on demand
shutil.rmtree(SITE / 'pdf', ignore_errors=True)
if (ROOT / 'shirim/pdf').exists(): shutil.copytree(ROOT / 'shirim/pdf', SITE / 'pdf')   # a PDF per song, /pdf/<id>.pdf (9.12)
shutil.rmtree(SITE / 'img', ignore_errors=True)
if any((ROOT / 'shirim/img').glob('*.*')): shutil.copytree(ROOT / 'shirim/img', SITE / 'img')   # song pictures: sheet (Google Images) + share card (og:image)
for sid in ids:
    t = common((ROOT / f'shirim/{sid}/index.html').read_text(encoding='utf-8'))
    t = t.replace(f'https://rediez.co.il/ma-hatav/shirim/{sid}/', DOM + sid)
    t = t.replace('https://rediez.co.il/ma-hatav/shirim/', DOM)
    t = t.replace("'../../", "'/ma-hatav/").replace('"../../', '"/ma-hatav/')   # the game, its sounds
    t = t.replace('href="../"', 'href="/"')                                        # back to the list
    t = t.replace('href="../contact.html"', f'href="/{quote("צור-קשר")}"').replace('href="../access.html"', f'href="/{quote("הצהרת-נגישות")}"').replace('href="../terms.html"', f'href="/{quote("תקנון")}"').replace('href="../privacy.html"', f'href="/{quote("מדיניות-פרטיות")}"')            # contact page (8.12), accessibility statement (9.12)
    t = t.replace('src="../song.js', 'src="/song.js').replace('href="../song.css', 'href="/song.css').replace('"more": "../sheets/', '"more": "/sheets/')
    t = t.replace('href="../pdf/', 'href="/pdf/')   # the song's PDF (9.12)
    t = t.replace('href="../blank.html"', f'href="/{quote(BLANK)}/"')   # blank sheets, at the old Re Diez address (Mali 11.12)
    t = t.replace('href="../kriat-tavim.html"', f'href="/{quote(LEARN)}/"')   # the guide (11.12)
    t = re.sub(r'<a href="../halilit.html" data-feature="recorder">[^<]*</a>', '', t) if not json.load(open('dev/features.json'))['features'].get('recorder') else t.replace('href="../halilit.html"', 'href="/' + quote('תווים-לחלילית') + '/"')   # recorder page (12.12): no footer link while it is beta only
    t = t.replace('src="../list.js', 'src="/list.js').replace('data-href="../ID/"', 'data-href="/ID"')   # the shared song list
    t = re.sub(r'href="\.\./([a-z0-9-]+)/"', lambda m: f'href="/{m.group(1)}"' if m.group(1) in ids else m.group(0), t)   # other songs (side list)
    assert '../' not in t, (sid, t[t.index('../') - 60:t.index('../') + 30])
    (SITE / f'{sid}.html').write_text(t, encoding='utf-8')

# ---- the list = home page, and the beginners page (the same list, only the easy songs) -> /מתחילים ----
from urllib.parse import quote
BEG = quote('תווים-למתחילים')   # Mali, 7.12: 'תווים למתחילים' is what people search for (was /מתחילים for a few minutes - that address redirects here)
LVL = {'beginners': 'תווים-למתחילים', 'intermediate': 'תווים-ברמה-בינונית', 'advanced': 'תווים-למתקדמים'}   # level pages (7.12)
LVL = {f: n for f, n in LVL.items() if (ROOT / 'shirim' / f'{f}.html').exists()}   # a level with no songs has no page (מתקדם, 8.12)
HOL = {'hanukkah': 'תווים-לשירי-חנוכה', 'purim': 'תווים-לשירי-פורים', 'pesach': 'תווים-לשירי-פסח', 'shabbat': 'תווים-לשירי-שבת-ושמחות',
       'rosh-hashana': 'תווים-לשירי-ראש-השנה', 'sukkot': 'תווים-לשירי-סוכות-ושמחת-תורה', 'classical': 'תווים-למוזיקה-קלאסית'}   # holiday pages (Mali 9.12)
HOL = {f'hag-{f}': n for f, n in HOL.items() if (ROOT / 'shirim' / f'hag-{f}.html').exists()}   # only holidays with 2+ approved songs have a page
def listpage(src, canon_from, canon_to, game_card):
    t = common((ROOT / src).read_text(encoding='utf-8'))
    t = rep(t, f'<link rel="canonical" href="{canon_from}">', f'<link rel="canonical" href="{canon_to}">')
    t = re.sub(r'href="([a-z0-9-]+)/"', lambda m: f'href="/{m.group(1)}"' if m.group(1) in ids else m.group(0), t)
    t = t.replace('href="../"', 'href="/ma-hatav/"').replace('href="./"', 'href="/"')
    for f, n in list(LVL.items()) + list(HOL.items()): t = t.replace(f'href="{f}.html"', f'href="/{quote(n)}"')
    t = t.replace('href="contact.html"', f'href="/{quote("צור-קשר")}"').replace('href="access.html"', f'href="/{quote("הצהרת-נגישות")}"').replace('href="terms.html"', f'href="/{quote("תקנון")}"').replace('href="privacy.html"', f'href="/{quote("מדיניות-פרטיות")}"')   # contact page (8.12), accessibility statement (9.12)
    t = t.replace('href="blank.html"', f'href="/{quote(BLANK)}/"')   # blank sheets (11.12)
    t = t.replace('href="kriat-tavim.html"', f'href="/{quote(LEARN)}/"')   # the guide (11.12)
    t = re.sub(r'<a href="halilit.html" data-feature="recorder">[^<]*</a>', '', t) if not json.load(open('dev/features.json'))['features'].get('recorder') else t.replace('href="halilit.html"', 'href="/' + quote('תווים-לחלילית') + '/"')   # recorder page (12.12): no footer link while it is beta only
    t = rep(t, 'src="list.js?v=', 'src="/list.js?v=').replace('data-href="ID/"', 'data-href="/ID"')   # the shared song list ("השירים שלי")
    assert '../' not in t
    if game_card:
        card = ('<a class="game" href="/ma-hatav/"><img src="/logo-clef.png" alt="" width="54" height="57">'
                '<span><b>תו-לי</b><small>משחק ללימוד קריאת תווים לילדים – אפשר גם לנגן על כלי אמיתי</small></span><em>לשחק ▸</em></a>')
        t = rep(t, '<span class="count">', card + '\n<span class="count">')
    css = ('.game{display:flex;align-items:center;gap:14px;background:#fff;border-radius:18px;padding:14px 18px;margin:0 0 14px;max-width:520px;'
           'box-shadow:0 2px 14px #1f234012;color:inherit;text-decoration:none;transition:transform .25s cubic-bezier(.45,0,.2,1)}'
           '.game:hover{transform:translateY(-2px)}.game img{width:46px;height:auto;flex:none}.game b{display:block;font-size:20px;line-height:1.2}'
           '.game small{display:block;font-size:14px;opacity:.72;line-height:1.35}.game em{margin-inline-start:auto;font-style:normal;font-weight:700;'
           'background:#ffc928;border-radius:999px;padding:8px 16px;white-space:nowrap}'
           '@media (max-width:600px){.game{gap:10px;padding:12px 14px}.game img{width:38px}.game b{font-size:18px}.game small{font-size:13px}.game em{padding:7px 12px;font-size:14px}}\n</style>')
    assert '</style>' in t; return t.replace('</style>', css, 1)   # the page's own style block (build_main may add a second one for switches that are off)
(SITE / 'index.html').write_text(listpage('shirim/index.html', 'https://rediez.co.il/ma-hatav/shirim/', DOM, False), encoding='utf-8')   # no game card (Mali, 8.12: the header already links to the game)
if (ROOT / 'shirim/access.html').exists():   # accessibility statement, rediez.co.il/הצהרת-נגישות (9.12)
    (SITE / 'הצהרת-נגישות.html').write_text(listpage('shirim/access.html', 'https://rediez.co.il/ma-hatav/shirim/access.html', DOM + quote('הצהרת-נגישות'), False), encoding='utf-8')
for f, n in (('terms', 'תקנון'), ('privacy', 'מדיניות-פרטיות')):   # terms + privacy (Mali 10.12)
    if (ROOT / f'shirim/{f}.html').exists(): (SITE / f'{n}.html').write_text(listpage(f'shirim/{f}.html', f'https://rediez.co.il/ma-hatav/shirim/{f}.html', DOM + quote(n), False), encoding='utf-8')
if (ROOT / 'shirim/contact.html').exists():   # contact page, rediez.co.il/צור-קשר (8.12)
    (SITE / 'צור-קשר.html').write_text(listpage('shirim/contact.html', 'https://rediez.co.il/ma-hatav/shirim/contact.html', DOM + quote('צור-קשר'), False), encoding='utf-8')
if (ROOT / 'shirim/blank.html').exists():   # דפי תווים ריקים (Mali 11.12): the page at its old address rediez.co.il/דפי_תווים/, the 14 PDFs at their old /wp-content/uploads/2012/08/<name>.pdf
    shutil.rmtree(SITE / 'blank', ignore_errors=True); (SITE / 'blank').mkdir(); (SITE / OLDUP).mkdir(parents=True, exist_ok=True)
    for f in (ROOT / 'shirim/blank').iterdir(): shutil.copy(f, (SITE / OLDUP if f.suffix == '.pdf' else SITE / 'blank') / f.name)
    t = listpage('shirim/blank.html', 'https://rediez.co.il/ma-hatav/shirim/blank.html', DOM + quote(BLANK) + '/', False)
    t = t.replace('href="blank/', f'href="/{OLDUP}').replace('src="blank/', 'src="/blank/')
    assert 'blank/' not in t.replace('/blank/', ''), 'a blank-sheet link was not rewritten'
    (SITE / BLANK).mkdir(exist_ok=True); (SITE / BLANK / 'index.html').write_text(t, encoding='utf-8')
if (ROOT / 'shirim/kriat-tavim.html').exists():   # קריאת תווים (Mali 11.12) at its old address rediez.co.il/קריאת-תווים/
    src = (ROOT / 'shirim/kriat-tavim.html').read_text(encoding='utf-8')
    src = rep(src, "const ROOT='../'", "const ROOT='/ma-hatav/'").replace('src="../results/', 'src="/ma-hatav/results/')   # piano sound + the finish drawing live with the game
    (ROOT / 'shirim/kriat-tavim.html').write_text(src, encoding='utf-8')
    t = listpage('shirim/kriat-tavim.html', 'https://rediez.co.il/ma-hatav/shirim/kriat-tavim.html', DOM + quote(LEARN) + '/', False)
    (SITE / LEARN).mkdir(exist_ok=True); (SITE / LEARN / 'index.html').write_text(t, encoding='utf-8')
for f, n in list(LVL.items()) + list(HOL.items()):
    (SITE / f'{n}.html').write_text(listpage(f'shirim/{f}.html', f'https://rediez.co.il/ma-hatav/shirim/{f}.html', DOM + quote(n), False), encoding='utf-8')

# ---- redirects ----
def redirect(to):
    return (f'<!doctype html><html lang="he"><head><meta charset="utf-8"><meta name="robots" content="noindex">'
            f'<link rel="canonical" href="{DOM}{to.lstrip("/")}"><meta http-equiv="refresh" content="0;url={to}">'
            f'<script>location.replace("{to}"+location.search)</script></head><body><a href="{to}">{DOM}{to.lstrip("/")}</a></body></html>\n')
os.makedirs(SITE / 'תווים', exist_ok=True)
(SITE / 'תווים' / 'index.html').write_text(redirect('/'), encoding='utf-8')
shutil.rmtree(ROOT / 'shirim')
os.makedirs(ROOT / 'shirim')
(ROOT / 'shirim' / 'index.html').write_text(redirect('/'), encoding='utf-8')
for f, n in list(LVL.items()) + list(HOL.items()): (ROOT / 'shirim' / f'{f}.html').write_text(redirect('/' + quote(n)), encoding='utf-8')
if (SITE / BLANK / 'index.html').exists(): (ROOT / 'shirim' / 'blank.html').write_text(redirect(f'/{quote(BLANK)}/'), encoding='utf-8')
if (SITE / LEARN / 'index.html').exists(): (ROOT / 'shirim' / 'kriat-tavim.html').write_text(redirect(f'/{quote(LEARN)}/'), encoding='utf-8')
(SITE / 'מתחילים.html').write_text(redirect('/' + BEG), encoding='utf-8')   # the first address, live for a few minutes on 7.12
for sid in ids:
    os.makedirs(ROOT / 'shirim' / sid)
    (ROOT / 'shirim' / sid / 'index.html').write_text(redirect('/' + sid), encoding='utf-8')
# ---- for Google: sitemap + robots ----
import datetime
day = datetime.date.today().isoformat()
urls = [DOM] + [DOM + quote(n) for n in LVL.values()] + [DOM + quote(n) for n in HOL.values()] + ([DOM + quote(BLANK) + '/'] if (SITE / BLANK / 'index.html').exists() else []) + ([DOM + quote(LEARN) + '/'] if (SITE / LEARN / 'index.html').exists() else []) + [DOM + s for s in ids] + [DOM + 'ma-hatav/']
pic = lambda u: (f'<image:image><image:loc>{DOM}img/{u[len(DOM):]}.png</image:loc></image:image>' if u[len(DOM):] in ids and (SITE / 'img' / f'{u[len(DOM):]}.png').exists() else '')   # the sheet picture of a song page (Google Images)
(SITE / 'sitemap.xml').write_text('<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">\n'
    + ''.join(f'<url><loc>{u}</loc><lastmod>{day}</lastmod>{pic(u)}</url>\n' for u in urls) + '</urlset>\n', encoding='utf-8')
(SITE / 'robots.txt').write_text(f'User-agent: *\nAllow: /\nDisallow: /ma-hatav/beta/\nDisallow: /sheets/\n\nSitemap: {DOM}sitemap.xml\n', encoding='utf-8')
print('site pages:', len(ids), 'songs + home page ->', SITE)
