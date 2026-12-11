# Run from the repo root (song_pages.py calls it at the end): python3 dev/learn.py
# קריאת תווים — the old Re Diez guide (2011, rediez.co.il/קריאת-תווים/) rewritten in the site's style (Mali 11.12, beta).
# Writes beta/shirim/kriat-tavim.html. The music examples are drawn with the game's own sheetSVG:
# the beta game is opened in headless Chrome with a few example "songs" appended to songs.js (they never reach the real songs.js).
# The page frame (header, footer, styles) is taken from beta/shirim/access.html, which song_pages.py writes just before.
import asyncio, json, html, re, subprocess, sys, time, os
from playwright.async_api import async_playwright
MAIN = '--main' in sys.argv   # production copy: beta/shirim-main (build_main copies it to shirim/), framed by the production access.html
OUT = 'beta/shirim-main/kriat-tavim.html' if MAIN else 'beta/shirim/kriat-tavim.html'
SITE = 'https://rediez.co.il/ma-hatav/'
LET = {'C': 0, 'D': 2, 'E': 4, 'F': 5, 'G': 7, 'A': 9, 'B': 11}
NAMES = {'C': 'דו', 'D': 'רה', 'E': 'מי', 'F': 'פה', 'G': 'סול', 'A': 'לה', 'B': 'סי'}
def midi(n):
    m = re.match(r'([A-G])([#b]?)(\d)', n); return (int(m[3]) + 1) * 12 + LET[m[1]] + (1 if m[2] == '#' else -1 if m[2] == 'b' else 0)
def name(n):
    m = re.match(r'([A-G])([#b]?)(\d)', n); return NAMES[m[1]] + ('♯' if m[2] == '#' else '♭' if m[2] == 'b' else '')
# example id: (notes 'C4 1,…', key signature, bars a line, width)
EX = {
  'sol':    ('G4 4', 0, 1, 230),
  'si':     ('B4 4', 0, 1, 230),
  'mi':     ('E4 4', 0, 1, 230),
  'do':     ('C4 4', 0, 1, 230),
  'scale':  ('C4 1,D4 1,E4 1,F4 1,G4 1,A4 1,B4 1,C5 1', 0, 2, 520),
  'lines':  ('E4 1,G4 1,B4 1,D5 1,F5 4', 0, 2, 430),
  'spaces': ('F4 1,A4 1,C5 1,E5 1', 0, 1, 330),
  'a-n':    ('G4 4', 0, 1, 230),
  'a-s':    ('G#4 4', 0, 1, 230),
  'a-f':    ('Gb4 4', 0, 1, 230),
  'a-b':    ('G#4 2,G4 2', 0, 1, 230),
  'bar':    ('F#4 1,G4 1,F#4 1,F4 1', 0, 1, 330),
  'key':    ('G4 1,F#4 1,E4 1,F4 1', 1, 1, 330),
  'ex':     ('C5 1,Bb4 1,A4 1,F#4 1,G4 1,E4 1,C#5 1,D5 1', 0, 2, 520),
  'q-bb':   ('Bb4 4', 0, 1, 230),
  'q-fs':   ('F#4 4', 0, 1, 230),
  'q-cs':   ('C#5 4', 0, 1, 230),
  'q-eb':   ('Eb4 4', 0, 1, 230),
  'q-gs':   ('G#4 4', 0, 1, 230),
}
QUIZ = ['C4', 'D4', 'E4', 'F4', 'G4', 'A4', 'B4', 'C5', 'D5', 'E5', 'F5', 'G5', 'A5']   # one note each, names hidden; the first 8 = דו עד דו
def songs_js():
    js = [f"{{id:'L-{k}',t:'x',m:'4/4',bar:4,pk:0,ks:{ks},c:'',bpm:90,game:0,n:'{n}'}}" for k, (n, ks, per, W) in EX.items()]
    js += [f"{{id:'Q-{q}',t:'x',m:'4/4',bar:4,pk:0,c:'',bpm:90,game:0,n:'{q} 4'}}" for q in QUIZ]
    return '\nSONGS.push(' + ','.join(js) + ');'
async def draw():
    srv = subprocess.Popen([sys.executable, '-m', 'http.server', '8797'], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(1)
    try:
        async with async_playwright() as p:
            b = await p.chromium.launch(); pg = await b.new_page()
            async def add(route):
                r = await route.fetch(); await route.fulfill(response=r, body=(await r.text()) + songs_js())
            await pg.route('**/songs.js*', add)
            await pg.goto('http://localhost:8797/beta/'); await pg.wait_for_function('window.tavli')
            get = "([id,per,W])=>tavli.sheet(tavli.songs.find(x=>x.id===id),per,W)"
            out = {k: await pg.evaluate(get, ['L-' + k, per, W]) for k, (n, ks, per, W) in EX.items()}
            out.update({k + '~n': await pg.evaluate(get, ['L-' + k, 1, 330]) for k, (n, ks, per, W) in EX.items() if per > 1})
            out.update({'Q-' + q: await pg.evaluate(get, ['Q-' + q, 1, 230]) for q in QUIZ})
            await b.close(); return out
    finally: srv.terminate()
SV = asyncio.run(draw())
for k, v in SV.items(): assert v and '<svg' in v, ('no drawing for', k)
E = html.escape
def pic(k):   # phones get one bar a line (bigger notes) for the two-bar examples
    return f'<div class="w">{SV[k]}</div><div class="n">{SV[k+"~n"]}</div>' if k + '~n' in SV else SV[k]
def fig(k, cap='', play=True, hide=False, label=''):
    notes = [x.split(' ')[0] for x in EX[k][0].split(',')]
    al = label or 'התווים: ' + ', '.join(name(x) for x in notes)
    w = EX[k][3]
    btn = '<button class="lp" type="button"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.5v13l10-6.5z"/></svg>האזנה</button>' if play else ''
    return (f'<figure class="fx{" nonames" if hide else ""}" data-m="{json.dumps([midi(x) for x in notes])}">'
            f'<div class="sv" role="img" aria-label="{E(al)}" style="max-width:{w}px">{pic(k)}</div>'
            f'<figcaption>{btn}{cap}</figcaption></figure>')
# a piano keyboard drawn in SVG. play=True: keys are buttons that sound; hl = {note: colour} paints keys (examples), dim = the other black keys fade
NOTE_COL = {'C': '#e5483f', 'D': '#f28c28', 'E': '#f2c21b', 'F': '#3fae5a', 'G': '#2fa6d8', 'A': '#7e57c2', 'B': '#e35d9c'}   # the game's note colours
def keyboard(octs=('4', '5'), cls='', play=True, hl=None, dim=False, label='מקלדת פסנתר מדו', playhl=False):
    W, H, BW, BH = 40, 150, 24, 92; hl = hl or {}
    whites = [o + l for o in octs for l in 'CDEFGAB']
    s = f'<svg class="{cls}" viewBox="0 0 {W*len(whites)+2} {H+2}" role="{"group" if play or playhl else "img"}" aria-label="{E(label)}">'
    btn = lambda n: f' tabindex="0" role="button" aria-label="{name(n)}"' if play or (playhl and n in hl) else ''
    for i, w in enumerate(whites):
        n = w[1] + w[0]; c = hl.get(n)
        s += (f'<g class="key wk{" hl" if c else ""}" data-m="{midi(n)}"{btn(n)}><rect x="{1+i*W}" y="1" width="{W}" height="{H}" rx="5"{f" style=\"fill:{c}\"" if c else ""}/>'
              f'<text x="{1+i*W+W/2}" y="{H-14}" text-anchor="middle">{name(n)}</text></g>')
    for i, w in enumerate(whites):
        if w[1] in 'CDFGA':
            n = w[1] + '#' + w[0]; c = hl.get(n)
            s += (f'<g class="key bk{" hl" if c else ""}{" dim" if dim and not c else ""}" data-m="{midi(n)}"{btn(n)}><rect x="{1+(i+1)*W-BW/2}" y="1" width="{BW}" height="{BH}" rx="3"{f" style=\"fill:{c}\"" if c else ""}/></g>')
    return s + '</svg>'
def kfig(hl, cap, label):
    soft = {n: (c if c == '#1f2340' else c + '4d') for n, c in hl.items()}   # Mali 11.12: the colours were too strong → 30% on white
    return f'<figure class="kx">{keyboard(("4",), play=False, hl=soft, dim=True, label=label, playhl=True)}<figcaption>{cap}</figcaption></figure>'
def small(k, cap):   # a small one-note picture with its caption (like the סול picture)
    n = EX[k][0].split(' ')[0]
    return (f'<figure class="fx sm" data-m="[{midi(n)}]"><div class="sv" role="img" aria-label="התו {name(n)}" style="max-width:230px">{SV[k]}</div>'
            f'<figcaption>{cap}</figcaption></figure>')
def chk(step, q, opts, ok, pic=''):   # a small check at the end of a section: the right answer marks the step done (Mali 11.12)
    b = ''.join(f'<button type="button"{" data-ok=\"1\"" if o == ok else ""}>{o}</button>' for o in opts)
    return (f'<div class="chk" data-step="{step}"><p class="cq"><span class="cn">בדיקה קטנה</span>{q}</p>{pic}<div class="co" role="group" aria-label="תשובות">{b}</div>'
            f'<p class="cm" role="status" aria-live="polite"></p></div>')
def pchk(step, q, pics, ok, m):   # choose the right picture (Mali 11.12: 'click the right staff' instead of words); pics = example ids, ok = the right one, m = its midi
    b = ''.join(f'<button type="button" class="pb"{" data-ok=\"1\"" if k == ok else ""} aria-label="חמשה {i+1}"><span class="nonames">{SV[k]}</span></button>' for i, k in enumerate(pics))
    return (f'<div class="chk" data-step="{step}" data-m="{m}"><p class="cq"><span class="cn">בדיקה קטנה</span>{q}</p><div class="co pics" role="group" aria-label="תשובות">{b}</div>'
            f'<p class="cm" role="status" aria-live="polite"></p></div>')
def lchk(step):   # one big staff, tap the line סול sits on (Mali 11.12: a big staff picture, click the right line)
    g = SV['Q-G4']; clef = re.search(r'<path d="([^"]+)" fill="#1f2340" transform="translate\(13\.0 64\.0\)', g)[1]
    head = re.search(r'<path class="nh" d="([^"]+)"', g)[1]
    S, Y0 = 16, 36; ys = [Y0 + i * S for i in range(5)]   # top line first; the line of סול = ys[3]
    k = S / 10 * 0.04
    v = f'<svg viewBox="0 0 250 {Y0+4*S+38}" role="group" aria-label="חמשה: חמישה קווים">'
    v += f'<path d="{clef}" fill="#1f2340" transform="translate(13 {ys[3]}) scale({k:.4f} -{k:.4f})"/>'
    v += ''.join(f'<line class="sl" x1="6" y1="{y}" x2="244" y2="{y}"/>' for y in ys)
    v += f'<path class="gh" d="{head}" transform="translate(150 {ys[3]}) scale({k:.4f} -{k:.4f})"/>'
    names = ['הקו העליון', 'הקו השני מלמעלה', 'הקו האמצעי', 'הקו השני מלמטה', 'הקו התחתון']
    v += ''.join(f'<rect class="hit" data-i="{i}"{" data-ok=\"1\"" if i == 3 else ""} x="60" y="{y-S/2}" width="190" height="{S}" tabindex="0" role="button" aria-label="{names[i]}"/>' for i, y in enumerate(ys))
    return (f'<div class="chk lchk" data-step="{step}"><p class="cq"><span class="cn">בדיקה קטנה</span>על איזה קו יושב התו סול? לחצו על הקו.</p>'
            f'<div class="bigst">{v}</svg></div><p class="cm" role="status" aria-live="polite"></p></div>')
def kchk(step, targets):   # a check on a playable keyboard: tap the right key, five notes one after another (Mali 11.12)
    t = json.dumps([[LET[x], NAMES[x]] for x in targets], ensure_ascii=False)
    return (f'<div class="chk kchk" data-step="{step}" data-t=\'{t}\'><p class="cq"><span class="cn">בדיקה קטנה</span>לחצו על הקליד <b class="kt"></b>.<span class="cc"></span></p>'
            f'<div class="kb kb1">{keyboard(("4",), label="מקלדת לבדיקה")}</div><p class="cm" role="status" aria-live="polite"></p></div>')
def mchk(step, qs):   # five questions in a row, each a note picture + three answers (Mali 11.12); qs = [(example id, [options], right)]
    d = json.dumps([{'s': SV[k], 'o': o, 'k': ok} for k, o, ok in qs], ensure_ascii=False)
    return (f'<div class="chk mchk" data-step="{step}"><p class="cq"><span class="cn">בדיקה קטנה</span>איזה תו זה?<span class="cc"></span></p><div class="cpic nonames" role="img" aria-label="תו עם סימן היתק"></div>'
            f'<div class="co" role="group" aria-label="תשובות"></div><p class="cm" role="status" aria-live="polite"></p><script type="application/json">{d}</script></div>')
QZ = {q: {'m': midi(q), 'n': NAMES[q[0]], 's': SV['Q-' + q]} for q in QUIZ}
EXA = [name(x.split(' ')[0]) for x in EX['ex'][0].split(',')]   # the exercise's answers, in order
import random; EXB = sorted(EXA, key=lambda x: random.Random(7).random())   # the name chips, mixed (fixed order, so the page doesn't change on every build)
random.Random(5).shuffle(EXB)
STEPS = [('hamesha', 'החמשה ומפתח סול'), ('tavim', 'התווים מדו עד דו'), ('tirgul', 'תרגול'), ('klidim', 'התווים על המקלדת'), ('heteq', 'דיאז, במול ובקר')]
TOC = ''.join(f'<a href="#{a}" data-s="{i+1}"><i aria-hidden="true">{i+1}</i><span>{t}</span></a>' for i, (a, t) in enumerate(STEPS))
ACC = {   # the דיאז / במול / בקר demo: staff picture + keyboard + a short explanation
  'n': ('a-n', {'G4': NOTE_COL['G']}, 'זה סול. בחרו סימן כדי לראות מה הוא עושה.'),
  's': ('a-s', {'G#4': '#ffc928'}, 'סול דיאז: חצי טון מעל סול. בפסנתר זה הקליד השחור שמימין לסול.'),
  'f': ('a-f', {'F#4': '#ffc928'}, 'סול במול: חצי טון מתחת לסול. בפסנתר זה הקליד השחור שמשמאל לסול.'),
  'b': ('a-b', {'G4': NOTE_COL['G']}, 'בקר מבטל את הדיאז: אחרי סול דיאז, הבקר מחזיר לסול הרגיל, הקליד הלבן.'),
}
ACCDATA = {k: {'s': SV[e], 'k': keyboard(('4',), play=False, hl=hl, label='מקלדת'), 't': t, 'm': [midi(x.split(' ')[0]) for x in EX[e][0].split(',')]} for k, (e, hl, t) in ACC.items()}
BODY = f"""<section class="hero" aria-labelledby="pageTitle"><div class="hin"><div><h1 id="pageTitle">קריאת תווים – מדריך למתחילים</h1>
<p>קריאת תווים מתחלקת לשני תחומים: קריאת הצלילים – איזה תו לנגן, וקריאת הקצב – כמה זמן הוא נמשך. כאן נתחיל מקריאת הצלילים, בחמישה שלבים קצרים. אפשר ללחוץ על כל תו ולשמוע אותו, ובסוף כל שלב יש בדיקה קטנה.</p></div></div></section>
<main class="learn">
<nav class="toc" aria-label="השלבים בעמוד"><div class="tl">{TOC}</div><p class="tp" aria-live="polite">חמישה שלבים</p></nav>

<section id="hamesha" aria-labelledby="h-hamesha"><h2 id="h-hamesha"><span class="sn">שלב 1</span>החמשה ומפתח סול</h2>
<p>את התווים כותבים על <b>חמשה</b> – חמישה קווים מקבילים. את הצליל מזהים לפי המקום שלו בחמשה: ככל שהתו גבוה יותר בחמשה, הצליל גבוה יותר.</p>
<p>בתחילת החמשה יש <b>מפתח</b>. הנפוץ ביותר הוא <b>מפתח סול</b>, והוא "מחבק" את הקו השני מלמטה – על הקו הזה יושב הצליל סול. כל שאר התווים נקראים ביחס אליו.</p>
{fig('sol','התו סול יושב על הקו השני מלמטה, בדיוק איפה שמפתח סול מסתלסל.')}
<p class="aside">יש גם <b>מפתח פה</b>, שבו מנגנים כלים נמוכים כמו צ'לו, בסון וטובה, וגם יד שמאל בפסנתר. כאן נשתמש במפתח סול.</p>
{lchk(1)}
</section>

<section id="tavim" aria-labelledby="h-tavim"><h2 id="h-tavim"><span class="sn">שלב 2</span>התווים מדו עד דו</h2>
<p>אלה שמונת התווים מדו נמוך ועד דו גבוה. כל תו עולה צעד אחד: פעם על קו, פעם בין שני קווים. מקו אחד לקו שמעליו עולים שני צלילים.</p>
{fig('scale','דו, רה, מי, פה, סול, לה, סי, דו')}
<p>שלושה תווים שכדאי לזכור, כי מהם קל למצוא את כל השאר:</p>
<div class="three">{small('si','<b>סי</b> נמצא על הקו האמצעי.')}{small('mi','<b>מי</b> נמצא על הקו התחתון.')}{small('do','<b>דו</b> נמצא שני צלילים מתחת למי, ולכן יש לו קו קטן משלו – <b>קו עזר</b>.')}</div>
<p>ועוד דרך לזכור: התווים שיושבים על הקווים, והתווים שבין הקווים.</p>
{fig('lines','על הקווים, מלמטה למעלה: מי, סול, סי, רה, פה')}
{fig('spaces','בין הקווים, מלמטה למעלה: פה, לה, דו, מי')}
{chk(2,'איזה תו זה?',['לה','סי','דו'],'סי',pic='<div class="cpic nonames" role="img" aria-label="תו על הקו האמצעי">'+SV['Q-B4']+'</div>')}
</section>

<section id="tirgul" aria-labelledby="h-tirgul"><h2 id="h-tirgul"><span class="sn">שלב 3</span>תרגול: איזה תו זה?</h2>
<p>מופיע תו אחד – בחרו את השם שלו. חמישה תווים בכל סבב. סבב עם 4 תשובות נכונות או יותר בניסיון הראשון משלים את השלב.</p>
<div class="quiz" id="quiz" data-step="3">
<div class="qrange" role="group" aria-label="טווח התווים"><button type="button" data-r="8" aria-pressed="true">דו עד דו</button><button type="button" data-r="13" aria-pressed="false">כל החמשה</button></div>
<div class="qcard"><div class="qnote nonames" role="img" aria-label="תו על החמשה"></div>
<div class="qbtns" role="group" aria-label="שם התו">{''.join(f'<button type="button" data-n="{n}">{n}</button>' for n in ['דו','רה','מי','פה','סול','לה','סי'])}</div>
<p class="qmsg" role="status" aria-live="polite"></p><p class="qcount" aria-hidden="true"></p></div>
<div class="qend" hidden><p class="qres" role="status"></p><div class="qgo"><button type="button" class="qagain">עוד סבב</button><a class="go" href="../">להמשיך לתרגל בתו-לי</a></div></div>
</div>
</section>

<section id="klidim" aria-labelledby="h-klidim"><h2 id="h-klidim"><span class="sn">שלב 4</span>התווים על המקלדת</h2>
<p>הקלידים השחורים בפסנתר מסודרים בקבוצות של שניים ושל שלושה, וזה מה שעוזר למצוא את התווים:</p>
<div class="krows">{kfig({'C4':NOTE_COL['C'],'D4':NOTE_COL['D'],'E4':NOTE_COL['E'],'C#4':'#1f2340','D#4':'#1f2340'},'שלושת הקלידים הלבנים סביב <b>שני</b> הקלידים השחורים הם <b>דו, רה, מי</b>.','דו, רה, מי סביב שני הקלידים השחורים')}{kfig({'F4':NOTE_COL['F'],'G4':NOTE_COL['G'],'A4':NOTE_COL['A'],'B4':NOTE_COL['B'],'F#4':'#1f2340','G#4':'#1f2340','A#4':'#1f2340'},'ארבעת הקלידים הלבנים סביב <b>שלושת</b> הקלידים השחורים הם <b>פה, סול, לה, סי</b>.','פה, סול, לה, סי סביב שלושת הקלידים השחורים')}{kfig({'C4':NOTE_COL['C'],'C#4':'#1f2340','D#4':'#1f2340'},'ואם רוצים לזכור רק דבר אחד: <b>דו</b> נמצא משמאל לשני הקלידים השחורים.','דו משמאל לשני הקלידים השחורים')}</div>
<p class="aside">אפשר ללחוץ על הקלידים הצבועים ולשמוע אותם. ועכשיו – מקלדת שלמה לנגינה:</p>
<div class="kb">{keyboard(cls='w')}{keyboard(('4',),'n')}</div>
{kchk(4,['F','C','A','E','G'])}
</section>

<section id="heteq" aria-labelledby="h-heteq"><h2 id="h-heteq"><span class="sn">שלב 5</span>דִּיאֶז, בֶּמוֹל וּבֵקָר</h2>
<p><b>סימני ההיתק</b> נכתבים לפני התו, ומשנים את הצליל בחצי טון:</p>
<ul><li><b>דִּיאֶז ♯</b> – לנגן חצי טון מעל התו הכתוב.</li><li><b>בֶּמוֹל ♭</b> – לנגן חצי טון מתחת לתו הכתוב.</li><li><b>בֵּקָר ♮</b> – מבטל את הדיאז או הבמול, וחוזרים לתו הרגיל.</li></ul>
<p>נסו בעצמכם: בחרו סימן, וראו מה קורה לתו ולקליד.</p>
<div class="acc" id="acc"><div class="ap"><div class="as nonames" role="img" aria-label="התו סול">{SV['a-n']}</div><div class="ak">{ACCDATA['n']['k']}</div></div>
<div class="ab" role="group" aria-label="סימן ההיתק"><button type="button" data-a="s" aria-pressed="false"><span aria-hidden="true">♯</span>דִּיאֶז</button><button type="button" data-a="f" aria-pressed="false"><span aria-hidden="true">♭</span>בֶּמוֹל</button><button type="button" data-a="b" aria-pressed="false"><span aria-hidden="true">♮</span>בֵּקָר</button></div>
<p class="at" role="status" aria-live="polite">{ACCDATA['n']['t']}</p></div>
<h3>סימן אחד לכל התיבה</h3>
<p>סימן היתק תקף עד סוף התיבה. אם אותו תו חוזר באותה תיבה, לא כותבים את הסימן שוב. בדוגמה: התו הראשון הוא פה דיאז, אחריו סול, ואז שוב פה דיאז – בלי לכתוב את הדיאז שוב. התו האחרון הוא פה רגיל, כי הבקר ביטל את הדיאז.</p>
{fig('bar','פה דיאז, סול, פה דיאז, פה (בקר)')}
<h3>סימנים ליד המפתח</h3>
<p>אפשר לכתוב את הדיאזים והבמולים פעם אחת, ליד המפתח. כך הם תקפים לכל הקטע, וחוסכים לכתוב אותם ליד כל תו. בדוגמה יש דיאז על הקו של פה, ולכן כל פה בקטע הוא פה דיאז – חוץ מהתו האחרון, שלפניו בא בקר.</p>
{fig('key','סול, פה דיאז, מי, פה (בקר)', label='התווים: סול, פה דיאז, מי, פה. ליד המפתח דיאז אחד, על פה')}
<h3>תרגיל</h3>
<p>מה שמות התווים? גררו כל שם אל התו שלו (או לחצו על שם ואז על התו). אפשר גם להציץ בתשובות.</p>
<figure class="fx nonames" id="exf" data-a='{json.dumps(EXA, ensure_ascii=False)}' data-m="{json.dumps([midi(x.split(' ')[0]) for x in EX['ex'][0].split(',')])}"><div class="sv" role="img" aria-label="תרגיל: שמונה תווים" style="max-width:{EX['ex'][3]}px">{pic('ex')}</div>
<div class="dd" aria-hidden="true"></div>
<figcaption><button class="lp" type="button"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.5v13l10-6.5z"/></svg>האזנה</button><button class="ans" type="button" aria-pressed="false">הצגת התשובות</button></figcaption>
<div class="bank" role="group" aria-label="שמות לגרירה: גררו כל שם אל התו שלו, או לחצו על שם ואז על התו">{''.join(f'<button type="button" class="chip" data-n="{n}">{n}</button>' for n in EXB)}</div><p class="cm dm" role="status" aria-live="polite"></p></figure>
{mchk(5,[('q-bb',['סי במול','סי','סי דיאז'],'סי במול'),('q-fs',['פה במול','פה','פה דיאז'],'פה דיאז'),('q-eb',['מי במול','מי','מי דיאז'],'מי במול'),('q-cs',['דו במול','דו','דו דיאז'],'דו דיאז'),('q-gs',['סול במול','סול','סול דיאז'],'סול דיאז')])}
</section>

<section class="next" aria-labelledby="h-next"><h2 id="h-next">ומה הלאה?</h2>
<div class="fin" hidden><img src="../../results/res-win.webp" alt="" width="150" height="150"><div><b>סיימתם את המדריך!</b><span>עברתם את כל חמשת השלבים ואת כל הבדיקות. עכשיו אתם יודעים לקרוא את התווים מדו עד דו, למצוא אותם על המקלדת ולזהות דיאז, במול ובקר.</span></div></div>
<p>הדרך הכי טובה ללמוד לקרוא תווים היא לקרוא הרבה. בתו-לי התווים מתקדמים אליכם ואתם מזהים אותם, והרמה עולה לאט. ובעמודי השירים יש שם מתחת לכל תו, כך שאפשר לנגן ולקרוא בו בזמן.</p>
<p>את קריאת הקצב – כמה זמן נמשך כל תו – נלמד בעמוד נפרד.</p>
<div class="qgo"><a class="go" href="../">למשחק תו-לי</a><a class="lk" href="beginners.html">תווים למתחילים ←</a></div>
</section>
</main>"""
CSS = """.hero .hin p{max-width:none;margin-bottom:0}.hero .hin{padding-bottom:18px}.learn{font-size:17px;line-height:1.7;padding-bottom:30px}
.learn h2{display:flex;align-items:baseline;gap:10px;font-size:24px;margin:40px 0 8px}.learn h2::before{display:none}.learn h2 .sn{font-size:14px;font-weight:600;color:#1a6f9a;background:#2fa6d81a;border-radius:999px;padding:1px 10px}.learn h3{font-size:19px;margin:26px 0 4px}
.learn ul{padding-inline-start:22px;margin:0 0 12px}.learn li{margin:3px 0}.learn .aside{font-size:15.5px;opacity:.8}.learn a{color:#1a6f9a}
.toc{position:sticky;top:61px;z-index:4;background:#f4f7fb;padding:8px 0 6px;border-bottom:1px solid #1f234014;margin-bottom:4px}
.tl{display:flex;gap:4px 16px;overflow-x:auto;scrollbar-width:none;white-space:nowrap}.tl::-webkit-scrollbar{display:none}
.tl a{display:inline-flex;align-items:center;gap:7px;color:#1f2340;text-decoration:none;font-size:15px;padding:3px 0;opacity:.85}.tl a:hover{opacity:1}
.tl i{font-style:normal;width:22px;height:22px;border-radius:50%;border:1.5px solid #1f234040;display:grid;place-items:center;font-size:12px;font-weight:700;flex:none;transition:background .4s cubic-bezier(.45,0,.2,1),border-color .4s}
.tl a.done i{background:#3fae5a;border-color:#3fae5a;color:#fff;font-size:0}.tl a.done i::after{content:"✓";font-size:13px}
.tp{margin:2px 0 0;font-size:13px;opacity:.75;min-height:1em}
.fx{margin:14px 0 18px;background:#fff;border-radius:16px;padding:12px 14px 10px;box-shadow:0 1px 8px #1f234012}
.fx .sv{margin:0 auto;cursor:pointer}.fx figcaption{display:flex;flex-wrap:wrap;align-items:center;justify-content:center;gap:8px 14px;font-size:15px;opacity:.9;margin-top:4px;text-align:center}
.three{display:grid;grid-template-columns:repeat(3,1fr);gap:14px;margin:10px 0 16px}.three .fx,.three .kx{margin:0;height:100%}
.fx.sm figcaption{display:block;line-height:1.5}
.krows{display:flex;flex-direction:column;gap:10px;margin:10px 0 12px;max-width:720px}.krows .kx{display:flex;align-items:center;gap:20px}.krows .kx svg{flex:none;width:260px;margin:0}.krows .kx figcaption{margin:0;text-align:start;font-size:16px}
.kx{margin:0;background:#fff;border-radius:16px;padding:12px 14px 10px;box-shadow:0 1px 8px #1f234012}.kx svg{display:block;width:100%;max-width:240px;height:auto;margin:0 auto;direction:ltr}.kx figcaption{font-size:15px;line-height:1.5;margin-top:8px;text-align:center}
.sv .n,.kb svg.n{display:none!important}.nonames .nn{display:none}.nonames .nh{fill:#1f2340}
.nh{transition:stroke-width .3s cubic-bezier(.45,0,.2,1);stroke:#ffc928;stroke-width:0;paint-order:stroke}.nh.on{stroke-width:190}
.lp,.ans,.qrange button,.qagain{font:inherit;font-size:15px;font-weight:600;color:#1f2340;background:#fff;border:1.5px solid #1f234026;border-radius:999px;padding:5px 14px;cursor:pointer;display:inline-flex;align-items:center;gap:6px}
.lp svg{width:15px;height:15px;fill:currentColor}.lp:hover,.ans:hover,.qrange button:hover,.qagain:hover{border-color:#1f234060}
.ans[aria-pressed=true],.qrange button[aria-pressed=true]{background:#1f2340;color:#fff;border-color:#1f2340}
.quiz{max-width:560px;margin:14px 0 10px}.qrange{display:flex;gap:6px;margin-bottom:10px}
.qcard{background:#fff;border-radius:16px;padding:14px 16px 12px;box-shadow:0 1px 8px #1f234012;text-align:center}
.qnote{max-width:230px;margin:0 auto}.qnote.ok .nh{fill:#3fae5a!important}
.qbtns{display:grid;grid-template-columns:repeat(7,1fr);gap:6px;margin:10px 0 4px;direction:ltr}
.qbtns button,.co button{font:inherit;font-weight:600;font-size:16px;padding:10px 0;border-radius:12px;border:1.5px solid #1f23401f;background:#f4f7fb;color:#1f2340;cursor:pointer;transition:background .2s,border-color .2s}
.qbtns button{border-radius:4px 4px 12px 12px;background:#fffdf6;box-shadow:inset 0 -4px 0 var(--nc,#1f234014)}
.qbtns button[data-n="דו"]{--nc:#e5483f80}.qbtns button[data-n="רה"]{--nc:#f28c2880}.qbtns button[data-n="מי"]{--nc:#f2c21b80}.qbtns button[data-n="פה"]{--nc:#3fae5a80}.qbtns button[data-n="סול"]{--nc:#2fa6d880}.qbtns button[data-n="לה"]{--nc:#7e57c280}.qbtns button[data-n="סי"]{--nc:#e35d9c80}
.qbtns button:hover,.co button:hover{border-color:#1f234055}.qbtns button.no,.co button.no{background:#fde4e2;border-color:#e8453c;animation:sh .35s}.qbtns button.yes,.co button.yes{background:#ddf2e1;border-color:#3fae5a}
@keyframes sh{25%{transform:translateX(-4px)}75%{transform:translateX(4px)}}
.qmsg{min-height:1.6em;margin:6px 0 0;font-weight:500}.qcount{margin:0;font-size:14px;opacity:.75}
.qend{background:#fff;border-radius:16px;padding:20px 16px;box-shadow:0 1px 8px #1f234012;text-align:center}.qres{font-size:20px;font-weight:700;margin:0 0 12px}
.qgo{display:flex;flex-wrap:wrap;align-items:center;justify-content:center;gap:12px 18px}.next .qgo{justify-content:flex-start;margin-top:6px}.learn .go{background:#ffc928;color:#1f2340;box-shadow:none;font-size:16px;padding:10px 22px}.learn .go:active{transform:none}.lk{font-weight:600}
.chk{margin:24px auto 8px;text-align:center;max-width:560px;border:1.5px dashed #1f23402e;border-radius:16px;padding:14px 16px 10px;background:#ffffff80;transition:border-color .4s,background .4s}
.chk.done{border-style:solid;border-color:#3fae5a;background:#3fae5a0d}
.cq{margin:0 0 10px;font-weight:500}.cn{display:inline-block;font-size:13px;font-weight:700;color:#1a6f9a;margin-inline-end:10px}
.co{display:flex;flex-wrap:wrap;justify-content:center;gap:8px;direction:ltr}.co.pics{gap:10px}.co .pb{padding:4px 6px;background:#fff;width:160px;border-radius:12px}.co .pb svg{display:block;width:100%;height:auto}.co button{padding:8px 16px;font-size:15.5px}.cm{min-height:1.5em;margin:8px 0 0;font-weight:500}.cm a{font-weight:600}
.bigst{max-width:440px;margin:0 auto 4px;background:#fff;border-radius:12px;padding:4px 0}.bigst svg{display:block;width:100%;height:auto;direction:ltr}
.sl{stroke:#1f2340;stroke-width:1.2;transition:stroke .25s,stroke-width .25s}.sl.hov{stroke:#2fa6d8;stroke-width:3}.sl.yes{stroke:#3fae5a;stroke-width:3.5}.sl.no{stroke:#e8453c;stroke-width:3.5}
.hit{fill:transparent;cursor:pointer;outline:none}.hit:focus-visible{fill:#2fa6d81f}.gh{fill:#3fae5a;opacity:0;transition:opacity .4s cubic-bezier(.45,0,.2,1)}.gh.on{opacity:1}.lchk.done .hit{cursor:default}
.cpic{max-width:200px;margin:-4px auto 8px;background:#fff;border-radius:12px}.kb1{max-width:340px!important;margin:0 auto 4px!important;box-shadow:none!important;padding:6px!important}
.kb{background:#fff;border-radius:16px;padding:14px;box-shadow:0 1px 8px #1f234012;margin:14px 0 6px;max-width:720px}.kb svg{display:block;width:100%;height:auto;direction:ltr}
.key{cursor:pointer;outline:none}.wk rect{fill:#fff;stroke:#1f234055;stroke-width:1.2}.wk text{font:500 13px Rubik,system-ui,sans-serif;fill:#1f2340b0}.wk.hl text{fill:#1f2340;font-weight:700}.bk rect{fill:#1f2340}.bk.dim rect{fill:#1f234033}
.wk.on rect,.wk:focus-visible rect{fill:#ffe9a6}.bk.on rect,.bk:focus-visible rect{fill:#5a6080}.kx .key,.ak .key{cursor:default}.kx .key[role=button]{cursor:pointer}.kx .wk.on rect{fill:#ffe9a6!important}
.acc{max-width:620px;background:#fff;border-radius:16px;padding:14px 16px 12px;box-shadow:0 1px 8px #1f234012;margin:14px 0 10px}
.ap{display:grid;grid-template-columns:1fr 1fr;gap:16px;align-items:center}.as{max-width:230px;margin:0 auto;width:100%}.ak svg{display:block;width:100%;max-width:260px;margin:0 auto;direction:ltr}
.ab{display:flex;justify-content:center;gap:8px;margin:12px 0 4px}.ab button{font:inherit;font-weight:600;font-size:16px;display:inline-flex;align-items:center;gap:7px;padding:8px 16px;border-radius:999px;border:1.5px solid #1f234026;background:#fff;color:#1f2340;cursor:pointer}
.ab button span{font-size:20px;line-height:1}.ab button[aria-pressed=true]{background:#1f2340;color:#fff;border-color:#1f2340}.at{text-align:center;margin:6px 0 0;min-height:3.2em}
.dd{position:absolute;inset:0;pointer-events:none}#exf{position:relative}.slot{position:absolute;transform:translateX(-50%);min-width:42px;height:28px;padding:0 6px;border:1.5px dashed #1f234055;border-radius:8px;background:#fff;pointer-events:auto;font-size:14px;font-weight:700;display:grid;place-items:center;cursor:pointer;transition:background .25s,border-color .25s}
.slot.over{border-color:#2fa6d8;background:#2fa6d81a}.slot.ok{border:1.5px solid #3fae5a;background:#ddf2e1;color:#1f2340;cursor:default}.slot.no{animation:sh .35s;border-color:#e8453c}
#exf .sv{padding-bottom:10px}.bank{display:flex;flex-wrap:wrap;justify-content:center;gap:8px;margin:12px 0 2px}
.chip{font:inherit;font-weight:700;font-size:15px;padding:6px 14px;border-radius:999px;border:1.5px solid #1f234026;background:#fffdf6;color:#1f2340;cursor:grab;touch-action:none;user-select:none}
.chip.sel{background:#1f2340;color:#fff}.chip.away{opacity:.3}.chip.ghost{position:fixed;z-index:20;transform:translate(-50%,-60%);pointer-events:none;box-shadow:0 6px 18px #1f234033;cursor:grabbing}.dm{text-align:center}
.fin{display:flex;align-items:center;gap:20px;background:#fff;border-radius:18px;padding:16px 22px;box-shadow:0 2px 14px #1f234012;border-top:5px solid #3fae5a;margin:10px 0 16px;max-width:720px}
.fin img{width:120px;height:auto;flex:none}.fin b{display:block;font-size:22px;color:#2e8a46;margin-bottom:4px}.fin span{font-size:16px}.fin[hidden]{display:none}.fin.pop{animation:okIn .6s cubic-bezier(.45,0,.2,1)}
@keyframes okIn{from{opacity:0;transform:translateY(10px)}to{opacity:1;transform:none}}
@media (max-width:600px){.fin{flex-direction:column;text-align:center;gap:8px}.co.pics{flex-direction:column;align-items:center}.co .pb{width:190px}.learn{font-size:16px}.three{grid-template-columns:1fr;gap:10px}.sv .w,.kb svg.w{display:none!important}.sv .n,.kb svg.n{display:block!important}.sv{max-width:330px!important}.three .sv{max-width:230px!important}
.qbtns{gap:4px}.qbtns button{font-size:14.5px;padding:9px 0}.wk text{font-size:15px}.kb{padding:8px}.ap{grid-template-columns:1fr;gap:6px}.krows .kx{flex-direction:column;gap:8px}.krows .kx svg{width:100%;max-width:280px}.krows .kx figcaption{text-align:center;font-size:15px}.ab button{padding:8px 12px;font-size:15px}.toc{top:55px;display:flex;align-items:center;justify-content:space-between;gap:10px;padding:8px 0}.tl{gap:6px}.tl a span{display:none}.tl i{width:28px;height:28px;font-size:13px}.tp{margin:0;font-size:14px}.learn h2{font-size:21px}}
@media (prefers-reduced-motion:reduce){.nh,.qbtns button,.co button,.tl i,.chk{transition:none;animation:none}}
</style>"""
G = open('beta/game.js').read()
PIANOJS = G[G.index('//PIANO —'):G.index('\n//PIANO-END')]
JS = """<script>
%s
const ROOT='../../';let AC=null,PL=null;
// iPhone (Mali 11.12: no sound on her phone): play even when the phone is on silent, and unlock the sound on the first real tap (iOS only accepts touchend/click, not pointerdown)
try{if(navigator.audioSession)navigator.audioSession.type='playback'}catch(e){}
function unlockAudio(){try{ac();const b=AC.createBuffer(1,1,22050),s=AC.createBufferSource();s.buffer=b;s.connect(AC.destination);s.start(0)}catch(e){}}
['touchend','click','keydown'].forEach(ev=>addEventListener(ev,function u(){unlockAudio();if(AC&&AC.state==='running')removeEventListener(ev,u,true)},true));
function ac(){if(!AC)AC=new(window.AudioContext||window.webkitAudioContext)();if(AC.state==='suspended')AC.resume();
  if(!PL)PL=fetch(ROOT+'sounds/piano-ms.json').then(r=>r.json()).then(s=>PIANO.init(AC,s)).catch(()=>{});return AC}
function beep(m,t,d){const o=AC.createOscillator(),g=AC.createGain();o.type='triangle';o.frequency.value=440*2**((m-69)/12);g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(.22,t+.01);g.gain.setTargetAtTime(0,t+d*.8,.08);o.connect(g);g.connect(AC.destination);o.start(t);o.stop(t+d+.4)}
const ready=async()=>{ac();if(!PIANO.ready())await Promise.race([PL,new Promise(r=>setTimeout(r,1500))])};
async function play(m,t,d=.9){await ready();const at=t||AC.currentTime+.02;if(!PIANO.note(AC,AC.destination,m,at,d,.8))beep(m,at,d)}
async function seq(M,step,els){await ready();const st=AC.currentTime+.08;M.forEach((m,i)=>{if(!PIANO.note(AC,AC.destination,m,st+i*step,step*.95,.8))beep(m,st+i*step,step*.95);if(els)setTimeout(()=>pulse(els[i],step*900),(st-AC.currentTime+i*step)*1000)})}
function blip(ok){ac();const t=AC.currentTime+.01,g=AC.createGain();g.connect(AC.destination);   // soft feedback when an answer has no note of its own (Mali 11.12)
  if(ok){[1046.5,1568].forEach((f,i)=>{const o=AC.createOscillator(),e=AC.createGain();o.type='sine';o.frequency.value=f;e.gain.setValueAtTime(.0001,t+i*.09);e.gain.linearRampToValueAtTime(.07,t+i*.09+.015);e.gain.setTargetAtTime(0,t+i*.09+.05,.12);o.connect(e);e.connect(g);o.start(t+i*.09);o.stop(t+i*.09+.8)})}
  else{const o=AC.createOscillator(),e=AC.createGain();o.type='sine';o.frequency.setValueAtTime(220,t);o.frequency.exponentialRampToValueAtTime(150,t+.18);e.gain.setValueAtTime(.0001,t);e.gain.linearRampToValueAtTime(.09,t+.02);e.gain.setTargetAtTime(0,t+.08,.06);o.connect(e);e.connect(g);o.start(t);o.stop(t+.5)}}
function pulse(el,ms){if(!el)return;el.classList.add('on');setTimeout(()=>el.classList.remove('on'),ms)}
const vis=r=>[...r.querySelectorAll('.nh')].filter(h=>h.getBoundingClientRect().width>0);
document.querySelectorAll('figure.fx').forEach(f=>{const M=JSON.parse(f.dataset.m);
  f.querySelector('.sv').addEventListener('click',e=>{const hs=vis(f);let b=-1,bd=1e9;hs.forEach((h,i)=>{const r=h.getBoundingClientRect(),d=Math.abs(r.left+r.width/2-e.clientX)+Math.abs(r.top+r.height/2-e.clientY)*.3;if(d<bd){bd=d;b=i}});if(b>=0){play(M[b]);pulse(hs[b],450)}});
  const lp=f.querySelector('.lp');if(lp)lp.addEventListener('click',()=>seq(M,.62,vis(f)));
  const an=f.querySelector('.ans');if(an)an.addEventListener('click',()=>{const on=an.getAttribute('aria-pressed')!=='true';an.setAttribute('aria-pressed',on);an.textContent=on?'הסתרת התשובות':'הצגת התשובות';f.classList.toggle('nonames',!on)})});
function keys(root,cb){root.querySelectorAll('.key[role=button]').forEach(k=>{const go=()=>{play(+k.dataset.m,0,1.2);pulse(k,350);if(cb)cb(k)};k.addEventListener('pointerdown',e=>{e.preventDefault();if(e.pointerType==='mouse')go()});k.addEventListener('pointerup',e=>{if(e.pointerType!=='mouse')go()});k.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();go()}})})}
keys(document.querySelector('.kb:not(.kb1)'));document.querySelectorAll('.kx').forEach(f=>keys(f));
// progress: 5 steps, each closed by a small check (Mali 11.12); remembered in this browser
const STEPS=document.querySelectorAll('.tl a'),N=STEPS.length;let DONE=[];try{DONE=JSON.parse(localStorage.getItem('rediez-learn')||'[]')}catch(e){}
function show(){STEPS.forEach(a=>{const d=DONE.includes(+a.dataset.s);a.classList.toggle('done',d);a.querySelector('i').setAttribute('aria-label',d?'הושלם':'')});
  document.querySelector('.tp').textContent=DONE.length?('השלמתם '+DONE.length+' מתוך '+N+' שלבים'+(DONE.length===N?' ✓':'')):'חמישה שלבים';
  document.querySelector('.fin').hidden=DONE.length<N;
  document.querySelectorAll('[data-step]').forEach(c=>{if(DONE.includes(+c.dataset.step))c.classList.add('done')})}
function done(step,msgEl){const first=!DONE.includes(step);if(first){DONE.push(step);try{localStorage.setItem('rediez-learn',JSON.stringify(DONE))}catch(e){}}show();
  if(first&&DONE.length===N){setTimeout(()=>{seq([60,64,67,72],.16);const f=document.querySelector('.fin');f.classList.add('pop');f.scrollIntoView({behavior:matchMedia('(prefers-reduced-motion:reduce)').matches?'auto':'smooth',block:'center'})},900)}
  if(msgEl){const nx=STEPS[step]?STEPS[step].getAttribute('href'):'#h-next';msgEl.innerHTML='✓ נכון! שלב '+step+' הושלם. <a href="'+nx+'">'+(step<N?'לשלב הבא ←':'ומה הלאה? ←')+'</a>'}}
document.querySelectorAll('.chk:not(.kchk)').forEach(c=>{const m=c.querySelector('.cm');c.querySelectorAll('.co button').forEach(b=>b.addEventListener('click',()=>{
  c.querySelectorAll('.co button').forEach(x=>x.classList.remove('yes','no'));
  if(b.dataset.ok){b.classList.add('yes');c.querySelectorAll('.cpic,.pb>span').forEach(p=>p.classList.remove('nonames'));if(c.dataset.m)play(+c.dataset.m);else blip(1);done(+c.dataset.step,m)}
  else{void b.offsetWidth;b.classList.add('no');blip(0);m.textContent='לא בדיוק. נסו שוב.'}}))});
document.querySelectorAll('.lchk').forEach(c=>{const m=c.querySelector('.cm'),L=c.querySelectorAll('.sl'),G=c.querySelector('.gh');let ok=false;
  c.querySelectorAll('.hit').forEach(h=>{const go=()=>{if(ok)return;const ln=L[+h.dataset.i];L.forEach(x=>x.classList.remove('no'));
    if(h.dataset.ok){ok=true;ln.classList.add('yes');G.classList.add('on');play(67);done(+c.dataset.step,m)}
    else{void ln.getBBox();ln.classList.add('no');blip(0);m.textContent='זה '+h.getAttribute('aria-label')+'. נסו שוב.';setTimeout(()=>ln.classList.remove('no'),700)}};
    h.addEventListener('click',go);h.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();go()}});
    h.addEventListener('pointerenter',()=>{if(!ok)L[+h.dataset.i].classList.add('hov')});h.addEventListener('pointerleave',()=>L[+h.dataset.i].classList.remove('hov'))})});
const shuf=a=>{for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
document.querySelectorAll('.kchk').forEach(c=>{const m=c.querySelector('.cm'),T=shuf(JSON.parse(c.dataset.t)),kt=c.querySelector('.kt'),cc=c.querySelector('.cc');let n=0,wait=false;
  const ask=()=>{kt.textContent=T[n][1];cc.textContent=' ('+(n+1)+' מתוך '+T.length+')'};ask();
  keys(c,k=>{if(wait||n>=T.length)return;if(+k.dataset.m%%12===T[n][0]){n++;if(n>=T.length){cc.textContent='';done(+c.dataset.step,m)}else{m.textContent='נכון!';wait=true;setTimeout(()=>{wait=false;m.textContent='';ask()},700)}}else{blip(0);m.textContent='זה '+k.getAttribute('aria-label')+'. נסו שוב.'}})});
document.querySelectorAll('.mchk').forEach(c=>{const Qs=shuf(JSON.parse(c.querySelector('script').textContent)),m=c.querySelector('.cm'),pic=c.querySelector('.cpic'),co=c.querySelector('.co'),cc=c.querySelector('.cc');let n=0,wait=false;
  const ask=()=>{const q=Qs[n];pic.innerHTML=q.s;pic.classList.add('nonames');cc.textContent=' ('+(n+1)+' מתוך '+Qs.length+')';m.textContent='';
    co.innerHTML=q.o.map(o=>'<button type="button">'+o+'</button>').join('');
    co.querySelectorAll('button').forEach(b=>b.addEventListener('click',()=>{if(wait)return;co.querySelectorAll('button').forEach(x=>x.className='');
      if(b.textContent===q.k){b.className='yes';pic.classList.remove('nonames');blip(1);n++;if(n>=Qs.length){cc.textContent='';done(+c.dataset.step,m)}else{m.textContent='נכון!';wait=true;setTimeout(()=>{wait=false;ask()},900)}}
      else{void b.offsetWidth;b.className='no';blip(0);m.textContent='לא בדיוק. נסו שוב.'}}))};ask()});
// דיאז / במול / בקר
const ACC=%s,AW=document.getElementById('acc');
AW.querySelectorAll('.ab button').forEach(b=>b.addEventListener('click',()=>{const on=b.getAttribute('aria-pressed')!=='true',k=on?b.dataset.a:'n',d=ACC[k];
  AW.querySelectorAll('.ab button').forEach(x=>x.setAttribute('aria-pressed',x===b&&on));
  AW.querySelector('.as').innerHTML=d.s;AW.querySelector('.ak').innerHTML=d.k;AW.querySelector('.at').textContent=d.t;seq(d.m,.7,vis(AW.querySelector('.as')))}));
AW.querySelector('.as').addEventListener('click',()=>{const k=(AW.querySelector('.ab [aria-pressed=true]')||{dataset:{a:'n'}}).dataset.a;seq(ACC[k].m,.7,vis(AW.querySelector('.as')))});
// the quiz (step 3: a round with 7+ right the first time)
const QZ=%s,QK=Object.keys(QZ),Q=document.getElementById('quiz'),QN=Q.querySelector('.qnote'),MSG=Q.querySelector('.qmsg'),CNT=Q.querySelector('.qcount'),END=Q.querySelector('.qend'),CARD=Q.querySelector('.qcard');
const QL=5;let R=8,i=0,first=0,tried=false,cur=null,last=null,busy=false;
function next(){if(i>=QL){CARD.hidden=true;END.hidden=false;const ok=first>=4;Q.querySelector('.qres').textContent=first+' מתוך '+QL+' נכון בניסיון הראשון'+(first>=QL?'. מצוין!':ok?'. יפה מאוד!':'. עוד סבב, ותגיעו ל־4?');if(ok)done(3);Q.querySelector('.qagain').focus();return}
  let k;do{k=QK[Math.floor(Math.random()*R)]}while(k===last);last=k;cur=QZ[k];tried=false;busy=false;
  QN.innerHTML=cur.s;QN.classList.add('nonames');QN.classList.remove('ok');MSG.textContent='';CNT.textContent='תו '+(i+1)+' מתוך '+QL;
  Q.querySelectorAll('.qbtns button').forEach(b=>b.className='')}
function restart(){i=0;first=0;CARD.hidden=false;END.hidden=true;next()}
Q.querySelectorAll('.qbtns button').forEach(b=>b.addEventListener('click',()=>{if(busy)return;
  if(b.dataset.n===cur.n){busy=true;if(!tried)first++;b.className='yes';QN.classList.remove('nonames');QN.classList.add('ok');play(cur.m);MSG.textContent='נכון, זה '+cur.n+'!';i++;setTimeout(next,1100)}
  else{tried=true;b.className='';void b.offsetWidth;b.className='no';blip(0);MSG.textContent='זה לא '+b.dataset.n+'. נסו שוב.'}}));
Q.querySelectorAll('.qrange button').forEach(b=>b.addEventListener('click',()=>{R=+b.dataset.r;Q.querySelectorAll('.qrange button').forEach(x=>x.setAttribute('aria-pressed',x===b));restart()}));
Q.querySelector('.qagain').addEventListener('click',restart);
restart();show();
// the exercise: drag each name under its note (or tap a name, then the note) — Mali 11.12
(function(){const F=document.getElementById('exf'),A=JSON.parse(F.dataset.a),M=JSON.parse(F.dataset.m),DD=F.querySelector('.dd'),BK=F.querySelector('.bank'),MS=F.querySelector('.dm');let sel=null,placed=new Set();
  function lay(){const fr=F.getBoundingClientRect(),hs=vis(F);DD.innerHTML='';hs.forEach((h,i)=>{const r=h.getBoundingClientRect(),sv=h.ownerSVGElement.getBoundingClientRect(),d=document.createElement('div');d.className='slot'+(placed.has(i)?' ok':'');d.dataset.i=i;d.textContent=placed.has(i)?A[i]:'';
    d.style.left=(r.left+r.width/2-fr.left)+'px';d.style.top=(sv.bottom-fr.top-24)+'px';d.addEventListener('click',()=>{if(sel)put(sel,i)});DD.appendChild(d)})}
  function put(chip,i){if(placed.has(i))return;const slot=DD.querySelector('[data-i="'+i+'"]');
    if(chip.dataset.n===A[i]){placed.add(i);chip.remove();sel=null;play(M[i]);lay();MS.textContent=placed.size===A.length?'כל השמות במקום. מצוין!':'';if(placed.size===A.length)setTimeout(()=>blip(1),500)}
    else{blip(0);if(slot){slot.classList.remove('no');void slot.offsetWidth;slot.classList.add('no')}MS.textContent='זה לא '+chip.dataset.n+'. נסו תו אחר.';chip.classList.remove('sel');sel=null}}
  BK.querySelectorAll('.chip').forEach(ch=>{ch.addEventListener('click',()=>{if(ch.dataset.drag)return;BK.querySelectorAll('.chip').forEach(x=>x.classList.toggle('sel',x===ch&&!x.classList.contains('sel')));sel=ch.classList.contains('sel')?ch:null;MS.textContent=sel?'עכשיו לחצו על התו של '+ch.dataset.n+'.':''});
    ch.addEventListener('pointerdown',e=>{const x0=e.clientX,y0=e.clientY;let g=null;
      const mv=ev=>{if(!g&&Math.hypot(ev.clientX-x0,ev.clientY-y0)>6){g=ch.cloneNode(true);g.className='chip ghost';document.body.appendChild(g);ch.classList.add('away')}
        if(g){ev.preventDefault();g.style.left=ev.clientX+'px';g.style.top=ev.clientY+'px';DD.querySelectorAll('.slot').forEach(s=>{const r=s.getBoundingClientRect();s.classList.toggle('over',ev.clientX>r.left-8&&ev.clientX<r.right+8&&ev.clientY>r.top-14&&ev.clientY<r.bottom+14)})}};
      const up=ev=>{removeEventListener('pointermove',mv);removeEventListener('pointerup',up);if(!g)return;g.remove();ch.classList.remove('away');ch.dataset.drag=1;setTimeout(()=>delete ch.dataset.drag,50);
        const o=DD.querySelector('.slot.over');DD.querySelectorAll('.slot').forEach(s=>s.classList.remove('over'));if(o)put(ch,+o.dataset.i)};
      addEventListener('pointermove',mv,{passive:false});addEventListener('pointerup',up)})});
  lay();new ResizeObserver(lay).observe(F);addEventListener('load',lay)})();
</script>"""
t = open(('beta/shirim-main' if MAIN else 'beta/shirim') + '/access.html', encoding='utf-8').read()
title = 'קריאת תווים – מדריך למתחילים עם תרגול'
desc = 'איך קוראים תווים: החמשה, מפתח סול, התווים מדו עד דו, התווים על המקלדת, דיאז, במול ובקר – עם דוגמאות לשמיעה ותרגול בתוך העמוד.'
t = re.sub(r'<title>[^<]*</title>', f'<title>{E(title)}</title>', t)
t = re.sub(r'<meta name="description" content="[^"]*">', f'<meta name="description" content="{E(desc)}">', t)
t = re.sub(r'<link rel="canonical" href="[^"]*">', f'<link rel="canonical" href="{SITE}shirim/kriat-tavim.html">', t)
t = t.replace(' class="on" aria-current="page"', '')
i = t.index('<section class="hero"'); j = t.index('</main>') + len('</main>')
t = t[:i] + BODY + t[j:]
t = t.replace('</style>', CSS, 1).replace('</body>', JS % (PIANOJS, json.dumps(ACCDATA, ensure_ascii=False), json.dumps(QZ, ensure_ascii=False)) + '\n</body>', 1)
open(OUT, 'w', encoding='utf-8').write(t); print(f'wrote {OUT} ({len(t)//1024} KB)')
