# Run from the repo root: python3 dev/song_pages.py
# Writes a web page for each song in dev/song_pages.json: beta/shirim/<id>/index.html
# (the beta copy says noindex; build_main.py copies approved ones to shirim/<id>/ for Google).
# It opens the beta game in headless Chrome (Playwright) to draw the sheet with the game's own code.
import asyncio,json,html,subprocess,sys,time,os
from playwright.async_api import async_playwright
SITE='https://rediez.co.il/ma-hatav/'          # change here when the domain is connected
PAGES={k:v for k,v in json.load(open('dev/song_pages.json')).items() if not k.startswith('_')}
NAMES=['דו','רה','מי','פה','סול','לה','סי']
def nm(n): return NAMES[n['d']%7]+('♯' if n['a']>0 else '♭' if n['a']<0 else '')
async def grab():
    srv=subprocess.Popen([sys.executable,'-m','http.server','8799'],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL);time.sleep(1)
    try:
        async with async_playwright() as p:
            b=await p.chromium.launch();pg=await b.new_page()
            await pg.goto('http://localhost:8799/beta/');await pg.wait_for_function('window.tavli')
            out={}
            for sid in PAGES:
                out[sid]=await pg.evaluate("""id=>{const s=tavli.songs.find(x=>x.id===id);if(!s)return null;
                  return {t:s.t,c:s.c,m:s.m,need:s.need,bpm:s.bpm,notes:s.notes.map(n=>({d:n.d,a:n.a,b:n.b,r:n.r,bar:!!n.bar})),sheet:tavli.sheet(s),sheet2:tavli.sheet(s,2,330)}}""",sid)
            await b.close();return out
    finally: srv.terminate()
def video(P):   # a recording of the song on YouTube (song_pages.json "youtube" = video id); loads only when scrolled to
    if not P.get('youtube'):return ''
    who=P.get('youtube_by','');E=html.escape
    return ('<section class="video noprint"><h2>להאזנה ביוטיוב</h2>'+(f'<p class="by">בביצוע {E(who)}</p>' if who else '')+
      f'<div class="yt"><iframe src="https://www.youtube-nocookie.com/embed/{E(P["youtube"])}" title="{E(P["h1"])} ביוטיוב" loading="lazy" '
      'allow="accelerometer; encrypted-media; gyroscope; picture-in-picture" allowfullscreen></iframe></div></section>')
def lyrics(P):   # the words, for songs whose words are free to use (song_pages.json "lines")
    if not P.get('lines'):return ''
    return '<section class="lyrics"><h2>מילים</h2><p>'+'<br>'.join(html.escape(l) for l in P['lines'])+'</p></section>'
def page(sid,P,s):
    used=sorted({(n['d'],n['a']) for n in s['notes']});names=' · '.join(dict.fromkeys(nm({'d':d,'a':a}) for d,a in used))
    url=f'{SITE}shirim/{sid}/'
    ld=json.dumps({"@context":"https://schema.org","@type":"MusicComposition","name":s['t'],"inLanguage":"he","composer":{"@type":"Person","name":"לחן עממי"} if 'עממי' in s['c'] else None,
        "musicalKey":P.get('key'),"url":url,"isPartOf":{"@type":"WebApplication","name":"תו-לי","url":SITE,"publisher":{"@type":"Organization","name":"רה דיאז"}}},ensure_ascii=False)
    ld=json.dumps({k:v for k,v in json.loads(ld).items() if v is not None},ensure_ascii=False)
    E=html.escape
    return f'''<!doctype html>
<html lang="he" dir="rtl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="robots" content="noindex">
<title>{E(P['title'])} | תו-לי</title>
<meta name="description" content="{E(P['description'])}">
<link rel="canonical" href="{url}">
<meta name="tavli-song" content="{E(s['t'])}">
<meta property="og:title" content="{E(P['title'])}"><meta property="og:description" content="{E(P['description'])}"><meta property="og:url" content="{url}"><meta property="og:type" content="article">
<link rel="icon" type="image/png" sizes="32x32" href="../../../favicon-clef-32.png"><link rel="apple-touch-icon" href="../../../apple-touch-icon-clef.png">
<link rel="preconnect" href="https://fonts.googleapis.com"><link href="https://fonts.googleapis.com/css2?family=Rubik:wght@400;500;700&display=swap" rel="stylesheet">
<script type="application/ld+json">{ld}</script>
<style>
*{{box-sizing:border-box}}body{{margin:0;font-family:Rubik,system-ui,sans-serif;color:#1f2340;background:#f4f7fb;line-height:1.6}}
.bar{{display:flex;align-items:center;gap:10px;padding:10px 18px;background:#fff;border-bottom:1px solid #1f234014}}
.bar img{{height:40px}}.bar a{{display:flex;align-items:center;gap:10px;color:inherit;text-decoration:none}}
.bar .all{{margin-inline-start:auto;font-weight:500;font-size:15px;color:#1f2340;opacity:.8}}.bar b{{display:block;font-size:19px;line-height:1.1}}.bar small{{display:block;font-size:12px;opacity:.6}}
main{{max-width:860px;margin:0 auto;padding:22px 18px 40px}}
h1{{font-size:clamp(26px,5vw,36px);line-height:1.15;margin:8px 0 4px}}.sub{{margin:0 0 14px;opacity:.7}}
.cta{{display:flex;flex-wrap:wrap;gap:10px;margin:18px 0 22px}}
.cta a,.cta button{{font:600 16px Rubik,system-ui,sans-serif;border:0;border-radius:999px;padding:11px 22px;cursor:pointer;text-decoration:none}}
.play{{background:#ffc928;color:#1f2340}}.print{{background:#fff;color:#1f2340;box-shadow:inset 0 0 0 2px #1f234026}}
.sheet{{background:#fff;border-radius:16px;padding:14px 12px;box-shadow:0 2px 14px #1f234012}}
h2{{font-size:21px;margin:28px 0 8px}}
.notes{{font-weight:500}}.lyrics p{{font-size:18px;line-height:1.9;margin:0}}.yt{{position:relative;aspect-ratio:16/9;border-radius:14px;overflow:hidden;background:#1f234010}}.yt iframe{{position:absolute;inset:0;width:100%;height:100%;border:0}}.video .by{{margin:0 0 8px;opacity:.7}}footer{{max-width:860px;margin:0 auto;padding:0 18px 30px;font-size:13px;opacity:.6}}
.game{{position:fixed;inset:0;z-index:10;background:#f4f7fb;display:flex;flex-direction:column}}.game[hidden]{{display:none}}.game iframe{{border:0;width:100%;flex:1;display:block}}
.close{{flex:none;font:600 14px Rubik,system-ui,sans-serif;border:0;padding:8px 16px;background:#1f2340;color:#fff;cursor:pointer;text-align:left}}
.opts{{display:flex;flex-wrap:wrap;gap:6px 18px;margin:0 2px 10px;font-size:15px}}.opts label{{display:flex;align-items:center;gap:6px;cursor:pointer}}.opts input{{width:18px;height:18px;accent-color:#1f2340}}
.mono .nh{{fill:#1f2340}}.sheet{{position:relative}}.mark{{position:absolute;width:26px;margin-left:-13px;border-radius:9px;background:#2fa6d833;pointer-events:none;transition:left .08s linear,top .15s}}.mark[hidden]{{display:none}}.nonames .nn{{display:none}}
.narrow{{display:none}}@media (max-width:600px){{.wide{{display:none}}.narrow{{display:block}}main{{padding:16px 12px 32px}}.sheet{{padding:10px 6px}}.cta{{flex-wrap:nowrap;gap:7px}}.cta a,.cta button{{font-size:15px;padding:10px 13px;white-space:nowrap}}}}
@media print{{.wide{{display:block}}.narrow{{display:none}}.opts,.bar,.cta,footer,.noprint{{display:none}}body{{background:#fff}}main{{padding:0}}.sheet{{box-shadow:none;padding:0}}.sys{{break-inside:avoid}}}}
</style></head><body>
<header class="bar"><a href="../../"><img src="../../../logo-clef.png" alt="" width="38" height="40"><span><b>תו-לי</b><small>רה דיאז – מדברים מוזיקה</small></span></a><a class="all" href="../">כל השירים</a></header>
<main>
<h1>{E(P['h1'])}</h1>
<p class="sub">{E(s['c'])} · {E(P.get('key',''))} · משקל {E(s['m'])}</p>
<p>{E(P['intro'])}</p>
<div class="cta"><a class="play" id="playGame" href="../../?song={sid}">לתרגל במשחק ▸</a><button class="print" id="listen">▶ האזנה</button><button class="print" onclick="print()">הדפסה</button></div>
<div class="opts"><label><input type="checkbox" id="mono" checked> תווים צבעוניים</label><label><input type="checkbox" id="nonames" checked> עם שמות התווים</label></div>
<div class="sheet" id="sheet"><div class="wide">{s['sheet']}</div><div class="narrow">{s['sheet2']}</div></div>
{lyrics(P)}
{video(P)}
<section class="noprint"><h2>אילו תווים יש בשיר?</h2><p class="notes">{E(names)}</p>
<h2>על השיר</h2><p>{E(P['about'])}</p></section>
</main>
<footer>תו-לי · רה דיאז – מדברים מוזיקה · משחק ללימוד קריאת תווים לילדים</footer>
<div class="game" id="game" hidden><button class="close" id="closeGame">✕ חזרה לתווים</button><iframe id="gameFrame" title="תו-לי – {E(s['t'])}" allow="autoplay"></iframe></div>
<script>
const NOTES={json.dumps([[60+12*(n['d']//7)+[0,2,4,5,7,9,11][n['d']%7]+n['a'],n['b']+n['r']] for n in s['notes']])},BPM={s['bpm']};
let AC,BUF=null,srcs=[],tm=[],playing=false;const LB=document.getElementById('listen'),SH=document.getElementById('sheet'),MK=document.createElement('div');MK.className='mark';MK.hidden=true;SH.appendChild(MK);
async function piano(){{if(BUF)return BUF;const l=await (await fetch('../../../sounds/piano.json')).json();
  BUF=await Promise.all(l.map(u=>new Promise(ok=>{{const b=atob(u.includes(',')?u.split(',')[1]:u),a=new Uint8Array(b.length);for(let j=0;j<b.length;j++)a[j]=b.charCodeAt(j);AC.decodeAudioData(a.buffer,ok,()=>ok(null))}})));return BUF}}
function mark(i){{const V=[...SH.querySelectorAll('.wide,.narrow')].find(e=>e.offsetParent)||SH,h=V.querySelectorAll('.nh')[i];if(!h){{MK.hidden=true;return}}const r=h.getBoundingClientRect(),sv=h.closest('svg').getBoundingClientRect(),o=SH.getBoundingClientRect();
  MK.hidden=false;MK.style.left=(r.left+r.width/2-o.left)+'px';MK.style.top=(sv.top-o.top+sv.height*.12)+'px';MK.style.height=(sv.height*.62)+'px';MK.style.width=(sv.width*.045)+'px';MK.style.marginLeft=(-sv.width*.0225)+'px';
  if(sv.bottom>innerHeight||sv.top<0)h.closest('.sys').scrollIntoView({{behavior:'smooth',block:'center'}})}}
function stop(){{srcs.forEach(x=>{{try{{x.stop()}}catch(e){{}}}});srcs=[];tm.forEach(clearTimeout);tm=[];playing=false;MK.hidden=true;LB.textContent='▶ האזנה'}}
LB.addEventListener('click',async()=>{{if(playing)return stop();AC=AC||new(window.AudioContext||window.webkitAudioContext)();AC.resume();LB.textContent='…';
  const B=await piano();playing=true;LB.textContent='■ עצירה';const beat=60/BPM;let t=AC.currentTime+.15,at=0;
  NOTES.forEach(([m,len],i)=>{{const b=B[m-60];if(b){{const s=AC.createBufferSource(),g=AC.createGain();s.buffer=b;s.connect(g);g.connect(AC.destination);g.gain.setValueAtTime(.85,t+at);g.gain.setTargetAtTime(0,t+at+Math.max(.3,len*beat*.9),.15);s.start(t+at);s.stop(t+at+len*beat+1);srcs.push(s)}}
    tm.push(setTimeout(()=>mark(i),(at+.15)*1000));at+=len*beat}});tm.push(setTimeout(stop,(at+.6)*1000))}});
for(const id of['mono','nonames'])document.getElementById(id).addEventListener('change',e=>document.getElementById('sheet').classList.toggle(id,!e.target.checked));
const G=document.getElementById('game'),F=document.getElementById('gameFrame');
document.getElementById('playGame').addEventListener('click',e=>{{e.preventDefault();F.src='../../?song={sid}&embed=1';G.hidden=false;document.body.style.overflow='hidden'}});
document.getElementById('closeGame').addEventListener('click',()=>{{G.hidden=true;F.src='about:blank';document.body.style.overflow=''}});
</script>
</body></html>
'''
def index(data):
    E=html.escape
    card=lambda sid:f'<a class="song" href="{sid}/"><b>{E(data[sid]["t"])}</b><span>{E(data[sid]["c"])}</span><small>{E(PAGES[sid].get("key",""))}</small></a>'
    groups={}                                   # one section per holiday, in the order they appear in song_pages.json; songs with no holiday go last
    for sid in PAGES: groups.setdefault(PAGES[sid].get('holiday',''),[]).append(sid)
    cards=''.join(f'<section><h2>{E("שירים ל"+h if h else "שירים נוספים")}</h2><div class="list">{"".join(card(x) for x in groups[h])}</div></section>'
                  for h in sorted(groups,key=lambda h:h==''))
    return f'''<!doctype html>
<html lang="he" dir="rtl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="robots" content="noindex">
<title>תווים לילדים עם שמות התווים – שירים להדפסה ולנגינה | תו-לי</title>
<meta name="description" content="תווים לשירים לילדים, עם שם מתחת לכל תו: שירי חנוכה, שירי פורים, שיר השמחה ועוד. להאזנה, להדפסה ולתרגול במשחק תו-לי.">
<link rel="canonical" href="{SITE}shirim/">
<link rel="icon" type="image/png" sizes="32x32" href="../../favicon-clef-32.png"><link rel="apple-touch-icon" href="../../apple-touch-icon-clef.png">
<link rel="preconnect" href="https://fonts.googleapis.com"><link href="https://fonts.googleapis.com/css2?family=Rubik:wght@400;500;700&display=swap" rel="stylesheet">
<style>
*{{box-sizing:border-box}}body{{margin:0;font-family:Rubik,system-ui,sans-serif;color:#1f2340;background:#f4f7fb;line-height:1.6}}
.bar{{display:flex;align-items:center;gap:10px;padding:10px 18px;background:#fff;border-bottom:1px solid #1f234014}}.bar img{{height:40px}}.bar a{{display:flex;align-items:center;gap:10px;color:inherit;text-decoration:none}}
.bar b{{display:block;font-size:19px;line-height:1.1}}.bar small{{display:block;font-size:12px;opacity:.6}}
main{{max-width:860px;margin:0 auto;padding:22px 18px 40px}}h1{{font-size:clamp(26px,5vw,36px);line-height:1.15;margin:8px 0 6px}}
.list{{display:grid;grid-template-columns:repeat(auto-fill,minmax(230px,1fr));gap:12px;margin-top:10px}}h2{{font-size:22px;margin:30px 0 0}}
.song{{background:#fff;border-radius:14px;padding:14px 16px;box-shadow:0 2px 14px #1f234012;color:inherit;text-decoration:none;display:flex;flex-direction:column}}
.song b{{font-size:20px}}.song span{{opacity:.75}}.song small{{opacity:.55}}.song:hover{{outline:2px solid #ffc928}}
footer{{max-width:860px;margin:0 auto;padding:0 18px 30px;font-size:13px;opacity:.6}}
</style></head><body>
<header class="bar"><a href="../"><img src="../../logo-clef.png" alt="" width="38" height="40"><span><b>תו-לי</b><small>רה דיאז – מדברים מוזיקה</small></span></a></header>
<main><h1>תווים לילדים, עם שמות התווים</h1>
<p>שירים מוכרים בתווים פשוטים, ומתחת לכל תו מופיע השם שלו. בכל שיר אפשר להאזין, להדפיס, או לתרגל קריאת תווים במשחק.</p>
{cards}</main>
<footer>תו-לי · רה דיאז – מדברים מוזיקה · משחק ללימוד קריאת תווים לילדים</footer>
</body></html>
'''
data=asyncio.run(grab())
for sid,P in PAGES.items():
    s=data[sid];assert s,('no song with id',sid)
    os.makedirs(f'beta/shirim/{sid}',exist_ok=True)
    open(f'beta/shirim/{sid}/index.html','w').write(page(sid,P,s));print('wrote',f'beta/shirim/{sid}/index.html')
open('beta/shirim/index.html','w').write(index(data));print('wrote beta/shirim/index.html')
