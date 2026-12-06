#!/usr/bin/env python3
"""Builds the Re Diez home page (rediez.co.il/) from the production songs list (shirim/index.html).

The home page = the songs list + a card for the game on top. Run after build_main.py:
    python3 dev/home_page.py ../malieli.github.io/index.html
then commit + push the malieli.github.io repo.
"""
import re, sys, pathlib

src = pathlib.Path(__file__).resolve().parent.parent / 'shirim' / 'index.html'
out = pathlib.Path(sys.argv[1] if len(sys.argv) > 1 else '../malieli.github.io/index.html')
t = src.read_text(encoding='utf-8')

def rep(a, b, c=1):
    global t
    n = t.count(a); assert n == c, (a[:60], n); t = t.replace(a, b)

# the home page is indexed (the song pages decide for themselves)
rep('<meta name="robots" content="noindex">\n', '')
rep('<link rel="canonical" href="https://rediez.co.il/ma-hatav/shirim/">', '<link rel="canonical" href="https://rediez.co.il/">')
rep('| תו-לי</title>', '| רה דיאז</title>')
# paths: the list sits in /ma-hatav/shirim/, the home page in /
t = re.sub(r'href="(?!https?:|#|\.\.?/)([a-z0-9-]+/)"', r'href="/ma-hatav/shirim/\1"', t)   # song pages
t = t.replace('href="../favicon', 'href="/favicon').replace('href="../apple', 'href="/apple').replace('src="../logo-clef.png"', 'src="/logo-clef.png"')
t = t.replace('href="../"', 'href="/ma-hatav/"').replace('href="./"', 'href="/"')
# brand: Re Diez first, the game is one of its things
rep('<span><b>תו-לי</b><small>רה דיאז – מדברים מוזיקה</small></span>', '<span><b>רה דיאז</b><small>מדברים מוזיקה</small></span>')
rep('<footer><span>תו-לי · רה דיאז – מדברים מוזיקה</span>', '<footer><span>רה דיאז – מדברים מוזיקה</span>')
# the game card under the title
card = ('<a class="game" href="/ma-hatav/"><img src="/logo-clef.png" alt="" width="54" height="57">'
        '<span><b>תו-לי</b><small>משחק ללימוד קריאת תווים לילדים – אפשר גם לנגן על כלי אמיתי</small></span><em>לשחק ▸</em></a>')
rep('<span class="count">', card + '\n<span class="count">')
css = ('.game{display:flex;align-items:center;gap:14px;background:#fff;border-radius:18px;padding:14px 18px;margin:0 0 14px;max-width:520px;'
       'box-shadow:0 2px 14px #1f234012;color:inherit;text-decoration:none;transition:transform .25s cubic-bezier(.45,0,.2,1)}'
       '.game:hover{transform:translateY(-2px)}.game img{width:46px;height:auto;flex:none}.game b{display:block;font-size:20px;line-height:1.2}'
       '.game small{display:block;font-size:14px;opacity:.72;line-height:1.35}.game em{margin-inline-start:auto;font-style:normal;font-weight:700;'
       'background:#ffc928;border-radius:999px;padding:8px 16px;white-space:nowrap}'
       '@media (max-width:600px){.game{gap:10px;padding:12px 14px}.game img{width:38px}.game b{font-size:18px}.game small{font-size:13px}.game em{padding:7px 12px;font-size:14px}}\n</style>')
rep('</style>', css)
out.write_text(t, encoding='utf-8')
print('home page written:', out, len(t))
