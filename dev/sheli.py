#!/usr/bin/env python3
"""The 'התווים שלי' page (beta/shirim/sheli/): a visitor uploads sheet music (PDF or picture), types its notes in,
and gets a page that looks and works like every song page (listening, marker, size, print). Mali 10.12.

Everything the visitor makes stays in their own browser (IndexedDB) — nothing goes to a server.
The page is made from a real song page (so it always has the same frame, header, tools and footer as the others);
the song-specific parts are taken out and beta/shirim/sheli.js fills them in the browser.
Run after dev/song_pages.py (song_pages.py calls it at the end).
"""
import os, re, hashlib, html, json

R = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
OUT = os.path.join(R, 'beta', 'shirim')
TEMPLATE = 'can-can'   # a one-staff, one-key song page: the frame we copy
SITE = 'https://rediez.co.il/ma-hatav/'

def cut(t, a, b, new):
    i = t.index(a); j = t.index(b, i) + len(b)
    return t[:i] + new + t[j:]

def piano_js():
    """beta/shirim/piano_sheet.js: the site's piano drawer (dev/piano_sheet.js) + its glyphs (the game's + dev/pieces/mg2.json), for the browser."""
    G = open(os.path.join(R, 'beta', 'game.js')).read(); i = G.index('const MG='); j = G.index('};', i)
    MG = json.loads(G[i + 9:j + 1]); MG.update(json.load(open(os.path.join(R, 'dev', 'pieces', 'mg2.json'))))
    code = open(os.path.join(R, 'dev', 'piano_sheet.js')).read(); code = code[:code.index("if(typeof require!=='undefined'")]
    open(os.path.join(OUT, 'piano_sheet.js'), 'w').write('// built by dev/sheli.py from dev/piano_sheet.js — do not edit by hand\nconst PIANO_MG=' + json.dumps(MG, separators=(',', ':')) + ';\n' + code)

def build():
    piano_js()
    t = open(os.path.join(OUT, TEMPLATE, 'index.html')).read()
    E = html.escape
    title = 'התווים שלי – העלאת תווים, האזנה והדפסה | רה דיאז'
    desc = 'מעלים קובץ תווים (PDF או תמונה), מקלידים את התווים ומקבלים עמוד תווים עם האזנה, סמן, הגדלה והדפסה. הכול נשמר רק במכשיר שלך.'
    t = re.sub(r'<title>.*?</title>', f'<title>{E(title)}</title>', t, count=1)
    t = re.sub(r'<meta name="description" content="[^"]*">', f'<meta name="description" content="{E(desc)}">', t, count=1)
    t = re.sub(r'<link rel="canonical" href="[^"]*">', f'<link rel="canonical" href="{SITE}shirim/sheli/">', t, count=1)
    t = re.sub(r'<meta name="tavli-song"[^>]*>\n?', '', t)
    t = re.sub(r'<meta (property="og:[^"]*"|name="twitter:card")[^>]*>', '', t)
    t = re.sub(r'<script type="application/ld\+json">.*?</script>\n?', '', t, flags=re.S)
    t = t.replace('</head>', '<link rel="stylesheet" href="../sheli.css?v=@@CSSV@@"></head>', 1)

    # the stage (player, settings, sheet, bottom bar) stays as it is; only the song's own parts go
    i = t.index('<div id="stage">'); j = t.index('<div class="pbar'); j = t.index('</div>\n</div>', j) + len('</div>\n</div>')
    stage = t[i:j]
    stage = re.sub(r'(<div class="sheet[^"]*" id="sheet"[^>]*>).*?(</div>\n<div class="pbar)', r'\1\2', stage, flags=re.S)
    stage = re.sub(r'<a class="kprint" data-feature="pdf".*?</a>', '', stage, flags=re.S)
    stage = stage.replace('<a class="kgame" id="playGame"', '<a class="kgame" id="playGame" hidden', 1)
    assert 'id="sheet"' in stage and 'id="listen"' in stage and 'id="pbar"' in stage

    brand = re.search(r'<p class="pbrand">.*?</p>', t, re.S).group(0)
    brand = re.sub(r'<span class="pu">[^<]*</span>', '<span class="pu">rediez.co.il</span>', brand)
    main = f'''<main>
{brand}
<p class="back noprint" id="back" hidden><a href="./">→ התווים שלי</a><span id="editL" hidden> · <a id="editLink" href="#">עריכה</a></span></p>
<h1 id="h1">התווים שלי</h1>
<div id="mine" class="mine" hidden>
<p class="lead">מעלים קובץ תווים – PDF או תמונה – מקלידים את התווים מולו, ומקבלים עמוד תווים כמו כל שיר באתר: עם האזנה, סמן, הגדלה והדפסה.
<b>הכול נשמר רק במכשיר הזה</b>, בדפדפן שלך. שום דבר לא עולה לאינטרנט.</p>
<p><a class="btn" href="#new">העלאת תווים</a></p>
<ul class="mlist" id="mlist"></ul>
<p class="empty" id="mempty" hidden>עוד אין כאן תווים. אפשר להתחיל בהעלאת קובץ.</p>
</div>
<div id="ed" class="ed" hidden></div>
<div id="view" hidden>
<p class="sub"><span id="credit"></span><span id="keyName"></span> · משקל <span id="meterName"></span></p>
{stage}
<section class="noprint"><h2>אילו תווים יש כאן?</h2><p class="notes" id="noteNames"></p>
<details class="orig" id="origBox" hidden><summary>הקובץ המקורי</summary><div id="orig"></div></details></section>
</div>
</main>'''
    i = t.index('<main>'); j = t.index('</main>') + len('</main>')
    t = t[:i] + main + t[j:]
    t = re.sub(r'<aside class="more[^"]*".*?</aside>', '', t, flags=re.S)
    t = re.sub(r'<script src="\.\./list\.js[^"]*" defer></script>\n?', '', t)
    flags = {k: v for k, v in json.loads(re.search(r'const PAGE=(\{.*?\});</script>', t, re.S).group(1)).items() if k in ('mm', 'p2', 'jp', 'root', 'game')}   # the same feature switches the song pages have now
    songjs = re.search(r'<script src="(\.\./song\.js\?v=[^"]+)"></script>', t).group(1)
    t = re.sub(r'<script>const PAGE=.*?</script>\n<script src="\.\./song\.js\?v=[^"]+"></script>',
               f'<script src="../sheli.js?v=@@JSV@@" data-song="{songjs}" data-piano="../piano_sheet.js?v=@@PJV@@" data-flags=\'{json.dumps(flags)}\'></script>', t, flags=re.S)
    assert 'sheli.js' in t and 'const PAGE=' not in t
    vh = lambda f: hashlib.md5(open(os.path.join(OUT, f), 'rb').read()).hexdigest()[:8]
    t = t.replace('@@CSSV@@', vh('sheli.css')).replace('@@JSV@@', vh('sheli.js')).replace('@@PJV@@', vh('piano_sheet.js'))
    os.makedirs(os.path.join(OUT, 'sheli'), exist_ok=True)
    open(os.path.join(OUT, 'sheli', 'index.html'), 'w').write(t)
    print('wrote', os.path.join(OUT, 'sheli', 'index.html'), len(t) // 1024, 'KB')

if __name__ == '__main__':
    build()
