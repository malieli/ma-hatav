# Run from the repo root (song_pages.py calls it at the end): python3 dev/learn.py
# קריאת תווים — the old Re Diez guide (2011, rediez.co.il/קריאת-תווים/) rewritten in the site's style (Mali 11.12, beta).
# Writes beta/shirim/kriat-tavim.html. The music examples are drawn with the game's own sheetSVG:
# the beta game is opened in headless Chrome with a few example "songs" appended to songs.js (they never reach the real songs.js).
# The page frame (header, footer, styles) is taken from beta/shirim/access.html, which song_pages.py writes just before.
import asyncio, json, html, re, subprocess, sys, time, os
from playwright.async_api import async_playwright
OUT = 'beta/shirim/kriat-tavim.html'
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
  'scale':  ('C4 1,D4 1,E4 1,F4 1,G4 1,A4 1,B4 1,C5 1', 0, 2, 520),
  'lines':  ('E4 1,G4 1,B4 1,D5 1,F5 4', 0, 2, 430),
  'spaces': ('F4 1,A4 1,C5 1,E5 1', 0, 1, 330),
  'acc':    ('F4 1,F#4 1,B4 1,Bb4 1', 0, 1, 330),
  'bar':    ('F#4 1,G4 1,F#4 1,F4 1', 0, 1, 330),
  'key':    ('G4 1,F#4 1,E4 1,F4 1', 1, 1, 330),
  'ex':     ('C5 1,Bb4 1,A4 1,F#4 1,G4 1,E4 1,C#5 1,D5 1', 0, 2, 520),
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
# the keyboard: two octaves C4–B5, white keys with their names, black keys between them
def keyboard(octs=('4', '5'), cls='w'):
    W, H, BW, BH = 40, 150, 24, 92
    whites = [o + l for o in octs for l in 'CDEFGAB']
    s = f'<svg class="{cls}" viewBox="0 0 {W*len(whites)+2} {H+2}" role="group" aria-label="מקלדת פסנתר מדו">'
    for i, w in enumerate(whites):
        n = w[1] + w[0]
        s += (f'<g class="key wk" data-m="{midi(n)}" tabindex="0" role="button" aria-label="{name(n)}"><rect x="{1+i*W}" y="1" width="{W}" height="{H}" rx="5"/>'
              f'<text x="{1+i*W+W/2}" y="{H-14}" text-anchor="middle">{name(n)}</text></g>')
    for i, w in enumerate(whites):
        if w[1] in 'CDFGA':
            n = w[1] + '#' + w[0]
            s += (f'<g class="key bk" data-m="{midi(n)}" tabindex="0" role="button" aria-label="{name(n)}"><rect x="{1+(i+1)*W-BW/2}" y="1" width="{BW}" height="{BH}" rx="3"/></g>')
    return s + '</svg>'
QZ = {q: {'m': midi(q), 'n': NAMES[q[0]], 's': SV['Q-' + q]} for q in QUIZ}
BODY = f"""<section class="hero" aria-labelledby="pageTitle"><div class="hin"><div><h1 id="pageTitle">קריאת תווים – מדריך למתחילים</h1>
<p>קריאת תווים מתחלקת לשני תחומים: קריאת הצלילים – איזה תו לנגן, וקריאת הקצב – כמה זמן הוא נמשך. כאן נתחיל מקריאת הצלילים. אפשר ללחוץ על כל תו ולשמוע אותו.</p></div></div></section>
<main class="learn">
<nav class="toc" aria-label="בעמוד הזה"><a href="#hamesha">החמשה ומפתח סול</a><a href="#tavim">התווים מדו עד דו</a><a href="#tirgul">תרגול</a><a href="#klidim">התווים על המקלדת</a><a href="#heteq">דיאז, במול ובקר</a></nav>

<section id="hamesha" aria-labelledby="h-hamesha"><h2 id="h-hamesha">החמשה ומפתח סול</h2>
<p>את התווים כותבים על <b>חמשה</b> – חמישה קווים מקבילים. את הצליל מזהים לפי המקום שלו בחמשה: ככל שהתו גבוה יותר בחמשה, הצליל גבוה יותר.</p>
<p>בתחילת החמשה יש <b>מפתח</b>. הנפוץ ביותר הוא <b>מפתח סול</b>, והוא "מחבק" את הקו השני מלמטה – על הקו הזה יושב הצליל סול. כל שאר התווים נקראים ביחס אליו.</p>
{fig('sol','התו סול יושב על הקו השני מלמטה, בדיוק איפה שמפתח סול מסתלסל.')}
<p class="aside">יש גם <b>מפתח פה</b>, שבו מנגנים כלים נמוכים כמו צ'לו, בסון וטובה, וגם יד שמאל בפסנתר. כאן נשתמש במפתח סול.</p>
</section>

<section id="tavim" aria-labelledby="h-tavim"><h2 id="h-tavim">התווים מדו עד דו</h2>
<p>אלה שמונת התווים מדו נמוך ועד דו גבוה. כל תו עולה צעד אחד: פעם על קו, פעם בין שני קווים. מקו אחד לקו שמעליו עולים שני צלילים.</p>
{fig('scale','דו, רה, מי, פה, סול, לה, סי, דו')}
<p>כמה נקודות שעוזרות לזכור:</p>
<ul><li><b>סי</b> נמצא על הקו האמצעי.</li><li><b>מי</b> נמצא על הקו התחתון.</li><li><b>דו</b> נמצא שני צלילים מתחת למי, ולכן צריך להוסיף לו קו קטן משלו – <b>קו עזר</b>.</li></ul>
<div class="two">{fig('lines','על הקווים, מלמטה למעלה: מי, סול, סי, רה, פה')}{fig('spaces','בין הקווים, מלמטה למעלה: פה, לה, דו, מי')}</div>
</section>

<section id="tirgul" aria-labelledby="h-tirgul"><h2 id="h-tirgul">תרגול: איזה תו זה?</h2>
<p>מופיע תו אחד – בחרו את השם שלו. עשרה תווים בכל סבב.</p>
<div class="quiz" id="quiz">
<div class="qrange" role="group" aria-label="טווח התווים"><button type="button" data-r="8" aria-pressed="true">דו עד דו</button><button type="button" data-r="13" aria-pressed="false">כל החמשה</button></div>
<div class="qcard"><div class="qnote nonames" role="img" aria-label="תו על החמשה"></div>
<div class="qbtns" role="group" aria-label="שם התו">{''.join(f'<button type="button" data-n="{n}">{n}</button>' for n in ['דו','רה','מי','פה','סול','לה','סי'])}</div>
<p class="qmsg" role="status" aria-live="polite"></p><p class="qcount" aria-hidden="true"></p></div>
<div class="qend" hidden><p class="qres"></p><div class="qgo"><button type="button" class="qagain">עוד סבב</button><a class="go" href="../">להמשיך לתרגל בתו-לי</a></div></div>
</div>
</section>

<section id="klidim" aria-labelledby="h-klidim"><h2 id="h-klidim">התווים על המקלדת</h2>
<p>הקלידים השחורים בפסנתר מסודרים בקבוצות של שניים ושל שלושה, וזה מה שעוזר למצוא את התווים:</p>
<ul><li>שלושת הקלידים הלבנים סביב <b>שני</b> הקלידים השחורים הם <b>דו, רה, מי</b>.</li><li>ארבעת הקלידים הלבנים סביב <b>שלושת</b> הקלידים השחורים הם <b>פה, סול, לה, סי</b>.</li><li>ואם רוצים לזכור רק דבר אחד: <b>דו</b> נמצא משמאל לשני הקלידים השחורים.</li></ul>
<div class="kb">{keyboard()}{keyboard(('4',),'n')}</div>
<p class="aside">אפשר ללחוץ על הקלידים ולנגן.</p>
</section>

<section id="heteq" aria-labelledby="h-heteq"><h2 id="h-heteq">דיאז, במול ובקר</h2>
<p><b>סימני ההיתק</b> נכתבים לפני התו, ומשנים את הצליל בחצי טון:</p>
<ul><li><b>דיאז ♯</b> – לנגן חצי טון מעל התו הכתוב.</li><li><b>במול ♭</b> – לנגן חצי טון מתחת לתו הכתוב.</li><li><b>בקר ♮</b> – מבטל את הדיאז או הבמול, וחוזרים לתו הרגיל.</li></ul>
<p>בפסנתר, חצי טון הוא הקליד הקרוב ביותר: פה דיאז הוא הקליד השחור שמימין לפה, וסי במול הוא הקליד השחור שמשמאל לסי.</p>
{fig('acc','פה, פה דיאז, סי, סי במול')}
<h3>סימן אחד לכל התיבה</h3>
<p>סימן היתק תקף עד סוף התיבה. אם אותו תו חוזר באותה תיבה, לא כותבים את הסימן שוב. בדוגמה: התו הראשון הוא פה דיאז, אחריו סול, ואז שוב פה דיאז – בלי לכתוב את הדיאז שוב. התו האחרון הוא פה רגיל, כי הבקר ביטל את הדיאז.</p>
{fig('bar','פה דיאז, סול, פה דיאז, פה (בקר)')}
<h3>סימנים ליד המפתח</h3>
<p>אפשר לכתוב את הדיאזים והבמולים פעם אחת, ליד המפתח. כך הם תקפים לכל הקטע, וחוסכים לכתוב אותם ליד כל תו. בדוגמה יש דיאז על הקו של פה, ולכן כל פה בקטע הוא פה דיאז – חוץ מהתו האחרון, שלפניו בא בקר.</p>
{fig('key','סול, פה דיאז, מי, פה (בקר)', label='התווים: סול, פה דיאז, מי, פה. ליד המפתח דיאז אחד, על פה')}
<h3>תרגיל</h3>
<p>מה שמות התווים? נסו לבד, ורק אחר כך הציצו בתשובות.</p>
<figure class="fx nonames" id="exf" data-m="{json.dumps([midi(x.split(' ')[0]) for x in EX['ex'][0].split(',')])}"><div class="sv" role="img" aria-label="תרגיל: שמונה תווים" style="max-width:{EX['ex'][3]}px">{pic('ex')}</div>
<figcaption><button class="lp" type="button"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.5v13l10-6.5z"/></svg>האזנה</button><button class="ans" type="button" aria-pressed="false">הצגת התשובות</button></figcaption></figure>
</section>

<section class="next" aria-labelledby="h-next"><h2 id="h-next">ומה הלאה?</h2>
<p>הדרך הכי טובה ללמוד לקרוא תווים היא לקרוא הרבה. בתו-לי התווים מתקדמים אליכם ואתם מזהים אותם, והרמה עולה לאט. ובעמודי השירים יש שם מתחת לכל תו, כך שאפשר לנגן ולקרוא בו בזמן.</p>
<p>את קריאת הקצב – כמה זמן נמשך כל תו – נלמד בעמוד נפרד.</p>
<div class="qgo"><a class="go" href="../">למשחק תו-לי</a><a class="lk" href="beginners.html">תווים למתחילים ←</a></div>
</section>
</main>"""
CSS = """.learn{font-size:17px;line-height:1.7;padding-bottom:30px}.learn>section>p,.learn>section>ul,.learn h3{max-width:720px}
.learn h2{display:block;font-size:24px;margin:38px 0 8px}.learn h2::before{display:none}.learn h3{font-size:19px;margin:26px 0 4px}
.learn ul{padding-inline-start:22px;margin:0 0 12px}.learn li{margin:3px 0}.learn .aside{font-size:15.5px;opacity:.8}.learn a{color:#1a6f9a}
.toc{display:flex;flex-wrap:wrap;gap:6px 18px;font-size:15px;padding:0 0 6px;border-bottom:1px solid #1f234014}.toc a{color:#1f2340;text-decoration:none;opacity:.78;padding:4px 0}.toc a:hover{opacity:1;text-decoration:underline;text-underline-offset:3px}
.fx{margin:14px 0 18px;background:#fff;border-radius:16px;padding:12px 14px 10px;box-shadow:0 1px 8px #1f234012}
.fx .sv{margin:0 auto;cursor:pointer}.fx figcaption{display:flex;flex-wrap:wrap;align-items:center;justify-content:center;gap:8px 14px;font-size:15px;opacity:.9;margin-top:4px;text-align:center}
.two{display:grid;grid-template-columns:1fr 1fr;gap:14px}.two .fx{margin:4px 0 14px}
.sv .n,.kb svg.n{display:none!important}@media (max-width:600px){.sv .w,.kb svg.w{display:none!important}.sv .n,.kb svg.n{display:block!important}.sv{max-width:330px!important}}.nonames .nn{display:none}.nonames .nh{fill:#1f2340}
.nh{transition:stroke-width .3s cubic-bezier(.45,0,.2,1);stroke:#ffc928;stroke-width:0;paint-order:stroke}.nh.on{stroke-width:190}
.lp,.ans,.qrange button,.qagain{font:inherit;font-size:15px;font-weight:600;color:#1f2340;background:#fff;border:1.5px solid #1f234026;border-radius:999px;padding:5px 14px;cursor:pointer;display:inline-flex;align-items:center;gap:6px}
.lp svg{width:15px;height:15px;fill:currentColor}.lp:hover,.ans:hover,.qrange button:hover,.qagain:hover{border-color:#1f234060}
.ans[aria-pressed=true],.qrange button[aria-pressed=true]{background:#1f2340;color:#fff;border-color:#1f2340}
.quiz{max-width:560px;margin:14px 0 10px}.qrange{display:flex;gap:6px;margin-bottom:10px}
.qcard{background:#fff;border-radius:16px;padding:14px 16px 12px;box-shadow:0 1px 8px #1f234012;text-align:center}
.qnote{max-width:230px;margin:0 auto}.qnote.ok .nh{fill:#3fae5a!important}
.qbtns{display:grid;grid-template-columns:repeat(7,1fr);gap:6px;margin:10px 0 4px;direction:rtl}
.qbtns button{font:inherit;font-weight:600;font-size:16px;padding:10px 0;border-radius:12px;border:1.5px solid #1f23401f;background:#f4f7fb;color:#1f2340;cursor:pointer;transition:background .2s,border-color .2s}
.qbtns button:hover{border-color:#1f234055}.qbtns button.no{background:#fde4e2;border-color:#e8453c;animation:sh .35s}.qbtns button.yes{background:#ddf2e1;border-color:#3fae5a}
@keyframes sh{25%{transform:translateX(-4px)}75%{transform:translateX(4px)}}
.qmsg{min-height:1.6em;margin:6px 0 0;font-weight:500}.qcount{margin:0;font-size:14px;opacity:.75}
.qend{background:#fff;border-radius:16px;padding:20px 16px;box-shadow:0 1px 8px #1f234012;text-align:center}.qres{font-size:20px;font-weight:700;margin:0 0 12px}
.qgo{display:flex;flex-wrap:wrap;align-items:center;justify-content:center;gap:12px 18px}.next .qgo{justify-content:flex-start;margin-top:6px}.learn .go{background:#ffc928;color:#1f2340;box-shadow:none;font-size:16px;padding:10px 22px}.learn .go:active{transform:none}.lk{font-weight:600}
.kb{background:#fff;border-radius:16px;padding:14px;box-shadow:0 1px 8px #1f234012;margin:14px 0 6px;max-width:720px}.kb svg{display:block;width:100%;height:auto;direction:ltr}
.key{cursor:pointer;outline:none}.wk rect{fill:#fff;stroke:#1f234055;stroke-width:1.2}.wk text{font:500 13px Rubik,system-ui,sans-serif;fill:#1f2340b0}.bk rect{fill:#1f2340}
.wk.on rect,.wk:focus-visible rect{fill:#ffe9a6}.bk.on rect,.bk:focus-visible rect{fill:#5a6080}
@media (max-width:600px){.learn{font-size:16px}.two{grid-template-columns:1fr;gap:0}.qbtns{gap:4px}.qbtns button{font-size:14.5px;padding:9px 0}.wk text{font-size:15px}.kb{padding:8px}}
@media (prefers-reduced-motion:reduce){.nh,.qbtns button{transition:none;animation:none}}
</style>"""
G = open('beta/game.js').read()
PIANOJS = G[G.index('//PIANO —'):G.index('\n//PIANO-END')]
JS = """<script>
%s
const ROOT='../../';let AC=null,PL=null;
function ac(){if(!AC)AC=new(window.AudioContext||window.webkitAudioContext)();if(AC.state==='suspended')AC.resume();
  if(!PL)PL=fetch(ROOT+'sounds/piano-ms.json').then(r=>r.json()).then(s=>PIANO.init(AC,s)).catch(()=>{});return AC}
function beep(m,t,d){const o=AC.createOscillator(),g=AC.createGain();o.type='triangle';o.frequency.value=440*2**((m-69)/12);g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(.22,t+.01);g.gain.setTargetAtTime(0,t+d*.8,.08);o.connect(g);g.connect(AC.destination);o.start(t);o.stop(t+d+.4)}
async function play(m,t,d=.9){ac();if(!PIANO.ready()){await Promise.race([PL,new Promise(r=>setTimeout(r,1500))])}const at=t||AC.currentTime+.02;if(!PIANO.note(AC,AC.destination,m,at,d,.8))beep(m,at,d)}
function pulse(el,ms){if(!el)return;el.classList.add('on');setTimeout(()=>el.classList.remove('on'),ms)}
let run=0;
document.querySelectorAll('figure.fx').forEach(f=>{const M=JSON.parse(f.dataset.m),H=()=>[...f.querySelectorAll('.nh')].filter(h=>h.getBoundingClientRect().width>0);
  f.querySelector('.sv').addEventListener('click',e=>{const hs=H();let b=-1,bd=1e9;hs.forEach((h,i)=>{const r=h.getBoundingClientRect(),d=Math.abs(r.left+r.width/2-e.clientX)+Math.abs(r.top+r.height/2-e.clientY)*.3;if(d<bd){bd=d;b=i}});if(b>=0){play(M[b]);pulse(hs[b],450)}});
  const lp=f.querySelector('.lp');if(lp)lp.addEventListener('click',async()=>{const my=++run;ac();if(!PIANO.ready())await Promise.race([PL,new Promise(r=>setTimeout(r,1500))]);const hs=H(),st=AC.currentTime+.08,step=.62;
    M.forEach((m,i)=>{if(!PIANO.note(AC,AC.destination,m,st+i*step,step*.95,.8))beep(m,st+i*step,step*.95);setTimeout(()=>{if(run===my)pulse(hs[i],step*900)},(st-AC.currentTime+i*step)*1000)})});
  const an=f.querySelector('.ans');if(an)an.addEventListener('click',()=>{const on=an.getAttribute('aria-pressed')!=='true';an.setAttribute('aria-pressed',on);an.textContent=on?'הסתרת התשובות':'הצגת התשובות';f.classList.toggle('nonames',!on)})});
document.querySelectorAll('.key').forEach(k=>{const go=()=>{play(+k.dataset.m,0,1.2);pulse(k,350)};k.addEventListener('pointerdown',e=>{e.preventDefault();go()});k.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();go()}})});
// the quiz
const QZ=%s,QK=Object.keys(QZ),Q=document.getElementById('quiz'),QN=Q.querySelector('.qnote'),MSG=Q.querySelector('.qmsg'),CNT=Q.querySelector('.qcount'),END=Q.querySelector('.qend'),CARD=Q.querySelector('.qcard');
let R=8,i=0,first=0,tried=false,cur=null,last=null,busy=false;
function next(){if(i>=10){CARD.hidden=true;END.hidden=false;Q.querySelector('.qres').textContent=first+' מתוך 10 נכון בניסיון הראשון'+(first>=9?'. מצוין!':first>=6?'. יפה מאוד!':'');Q.querySelector('.qagain').focus();return}
  let k;do{k=QK[Math.floor(Math.random()*R)]}while(k===last);last=k;cur=QZ[k];tried=false;busy=false;
  QN.innerHTML=cur.s;QN.classList.add('nonames');QN.classList.remove('ok');MSG.textContent='';CNT.textContent='תו '+(i+1)+' מתוך 10';
  Q.querySelectorAll('.qbtns button').forEach(b=>b.className='')}
function restart(){i=0;first=0;CARD.hidden=false;END.hidden=true;next()}
Q.querySelectorAll('.qbtns button').forEach(b=>b.addEventListener('click',()=>{if(busy)return;
  if(b.dataset.n===cur.n){busy=true;if(!tried)first++;b.className='yes';QN.classList.remove('nonames');QN.classList.add('ok');play(cur.m);MSG.textContent='נכון, זה '+cur.n+'!';i++;setTimeout(next,1100)}
  else{tried=true;b.className='';void b.offsetWidth;b.className='no';MSG.textContent='זה לא '+b.dataset.n+'. נסו שוב.'}}));
Q.querySelectorAll('.qrange button').forEach(b=>b.addEventListener('click',()=>{R=+b.dataset.r;Q.querySelectorAll('.qrange button').forEach(x=>x.setAttribute('aria-pressed',x===b));restart()}));
Q.querySelector('.qagain').addEventListener('click',restart);
restart();
</script>"""
t = open('beta/shirim/access.html', encoding='utf-8').read()
title = 'קריאת תווים – מדריך למתחילים עם תרגול'
desc = 'איך קוראים תווים: החמשה, מפתח סול, התווים מדו עד דו, התווים על המקלדת, דיאז, במול ובקר – עם דוגמאות לשמיעה ותרגול בתוך העמוד.'
t = re.sub(r'<title>[^<]*</title>', f'<title>{E(title)}</title>', t)
t = re.sub(r'<meta name="description" content="[^"]*">', f'<meta name="description" content="{E(desc)}">', t)
t = re.sub(r'<link rel="canonical" href="[^"]*">', f'<link rel="canonical" href="{SITE}shirim/kriat-tavim.html">', t)
t = t.replace(' class="on" aria-current="page"', '')
i = t.index('<section class="hero"'); j = t.index('</main>') + len('</main>')
t = t[:i] + BODY + t[j:]
t = t.replace('</style>', CSS, 1).replace('</body>', JS % (PIANOJS, json.dumps(QZ, ensure_ascii=False)) + '\n</body>', 1)
open(OUT, 'w', encoding='utf-8').write(t); print(f'wrote {OUT} ({len(t)//1024} KB)')
