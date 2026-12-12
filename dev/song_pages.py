# Run from the repo root: python3 dev/song_pages.py
# Writes a web page for each song in dev/song_pages.json: beta/shirim/<id>/index.html
# (the beta copy says noindex; build_main.py copies approved ones to shirim/<id>/ for Google).
# It opens the beta game in headless Chrome (Playwright) to draw the sheet with the game's own code.
import asyncio,json,html,subprocess,sys,time,os,re,hashlib
from playwright.async_api import async_playwright
SITE='https://rediez.co.il/ma-hatav/'          # change here when the domain is connected
SHEETS={}
ZOOM={}   # bigger / smaller notes (switch zoom): 3 bars a line and 1 bar a line, every key, loaded only when asked for (sheets/<id>-z.html)
EXT_LINKS=[  # outside sheet-music libraries, on the songs list page (Mali, 7.12; the first two were on the old Re Diez page)
  ('IMSLP','ספרייה ענקית של תווים קלאסיים חופשיים','https://imslp.org/'),
  ('8notes','תווים לכלים שונים, הרבה מהם למתחילים','https://www.8notes.com/'),
  ('Mutopia Project','תווים קלאסיים חופשיים, בהדפסה נקייה','https://www.mutopiaproject.org/'),
  ('CPDL','ספרייה חופשית של תווים למקהלות','https://www.cpdl.org/'),
  ('Musopen','תווים והקלטות קלאסיים, חופשיים לשימוש','https://musopen.org/'),
  ('תווים ישראליים','תווים לשירים ישראליים מוכרים','https://tavisraeli.co.il/'),
]
EXT=''.join(f'<li><a href="{u}" target="_blank" rel="noopener"><b>{html.escape(n)}</b><span>{html.escape(d)}</span><small>{u.split("//")[1].rstrip("/")}</small></a></li>' for n,d,u in EXT_LINKS)
# two independent switches per song in beta/songs.js: game:0 = not in the game's song list, site:0 = no page on the site
NO_SITE=set(re.findall(r"id:'([^']+)'[^}]*?\bsite:0",open('beta/songs.js').read()))
PAGES={k:v for k,v in json.load(open('dev/song_pages.json')).items() if not k.startswith('_') and k not in NO_SITE}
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
                  const v=x=>({k:x.key||(s.keys||[])[0]||null,notes:x.notes.map(n=>({d:n.d,a:n.a,b:n.b,r:n.r,bar:!!n.bar,ts:n.ts||null,rep:!!n.rep,vo:n.vo||0,fe:!!n.fe,tr:!!n.tr,gr:n.gr||null})),seq:x.seq||null,sheet:tavli.sheet(x),sheet2:tavli.sheet(x,2,330),sheet2n:tavli.sheet(x,2,330,false,true),tab:tavli.sheet(x,4,520,true),tab2:tavli.sheet(x,2,330,true),z8:tavli.sheet(x,8,940),zt8:tavli.sheet(x,8,940,true),z6:tavli.sheet(x,6,720),zt6:tavli.sheet(x,6,720,true),z5:tavli.sheet(x,5,620),zt5:tavli.sheet(x,5,620,true),z3:tavli.sheet(x,3,430),z1:tavli.sheet(x,1,230),zt3:tavli.sheet(x,3,430,true),zt1:tavli.sheet(x,1,230,true)});
                  const ks=(s.keys||[null]).map(k=>k?tavli.transpose(s,k.replace(/[+-]$/,'')):s),sh=s.sh;
                  return {t:s.t,c:s.c,m:s.m,pno:s.pno||0,lv:s.lv||null,gmax:s.gmax||0,game:s.game===0?0:1,need:s.need,bpm:s.bpm,seq:s.seq||null,sh:sh?s.sh:0,sm:sh&&s.sm?s.sm:0,vars:sh?[...ks.map(x=>({...v(tavli.shorten(x)),short:1})),...(s.sm?ks.map(x=>({...v(tavli.shorten(x,true)),mid:1})):[]),...ks.map(v)]:ks.map(v)}}""",sid)
                if out[sid]:sq=out[sid]['seq'];out[sid].update(out[sid]['vars'][0]);out[sid]['seq']=sq
                if out[sid] and out[sid].get('lv'):out[sid]['lvo']=out[sid]['lv'].split(',')[-1]   # a level set by hand (songs.js lv:'short,middle,full'): the song's level = the full version's
                # the page's seq = the full version's (the short one is played once)
            await b.close();return out
    finally: srv.terminate()
def video(P):   # a recording of the song on YouTube (song_pages.json "youtube" = video id); loads only when scrolled to
    if not P.get('youtube'):return ''
    who=P.get('youtube_by','');E=html.escape
    return ('<section class="video noprint"><h2>להאזנה ביוטיוב</h2>'+(f'<p class="by">בביצוע {E(who)}</p>' if who else '')+
      f'<div class="yt"><iframe src="https://www.youtube-nocookie.com/embed/{E(P["youtube"])}" title="{E(P["h1"])} ביוטיוב" loading="lazy" '
      'allow="accelerometer; encrypted-media; gyroscope; picture-in-picture" allowfullscreen></iframe></div></section>')
def zmr(P):   # link to the song's page on Zemereshet (song_pages.json "zemereshet" = its id), Mali 8.12
    z=P.get('zemereshet');L=P.get('link')   # "link":{"url","text"} = any other interesting page (Mali 9.12)
    return (f'<p class="zmr"><a href="https://www.zemereshet.co.il/song.asp?id={html.escape(z)}" target="_blank" rel="noopener">עוד על השיר, הקלטות ותולדותיו – באתר זמרשת ←</a></p>' if z else '')+(f'<p class="zmr"><a href="{html.escape(L["url"])}" target="_blank" rel="noopener">{html.escape(L["text"])} ←</a></p>' if L else '')
def lyrics(P):   # the words, for songs whose words are free to use (song_pages.json "lines")
    if not P.get('lines'):return ''
    return '<section class="lyrics"><h2>מילים</h2><p>'+'<br>'.join(html.escape(l) for l in P['lines'])+'</p></section>'

ICO_GAME='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.5v13l10-6.5z" fill="currentColor"/></svg>'
ICO_SONGS='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 18.5a2.5 2.5 0 1 1-2.5-2.5H9V5l11-2v12.5a2.5 2.5 0 1 1-2.5-2.5H20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>'
ICO_GEAR='<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/></svg>'   # general settings (Mali 12.12) — the game's own gear
def nav(game,songs,assets,here):
    """the site header: logo + name on the right, a short menu on the left. game/songs/assets = relative paths from this page."""
    item=lambda href,ico,label,key:f'<a href="{href}"{' class="on" aria-current="page"' if here==key else ''}>{ico}<span>{label}</span></a>'
    return (f'<header class="bar"><a class="brand" href="{songs}"><img src="{assets}logo-clef.png" alt="" width="38" height="40">'
            f'<span><b>רה דיאז</b><small>מדברים מוזיקה</small></span></a>'
            f'<nav>{item(game,ICO_GAME,"משחק קריאת תווים","game")}{item(songs,ICO_SONGS,"תווים לשירים","songs")}'
            f'<button type="button" class="gearB" id="gear" data-feature="settings" aria-label="הגדרות" title="הגדרות" aria-haspopup="dialog" aria-expanded="false">{ICO_GEAR}</button></nav></header>')
NAV_CSS=(".bar{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:10px 18px;background:#fff;border-bottom:1px solid #1f234014;position:sticky;top:0;z-index:5}"
 ".bar .brand{display:flex;align-items:center;gap:10px;color:inherit;text-decoration:none}.bar img{height:40px;width:auto}"
 ".bar b{display:block;font-size:19px;line-height:1.1}.bar small{display:block;font-size:12px;opacity:.78}"
 ".bar nav{display:flex;gap:4px}.bar nav a{display:flex;align-items:center;gap:6px;padding:8px 14px;border-radius:999px;color:#1f2340;text-decoration:none;font-weight:600;font-size:15px}"
 ".bar nav a:hover{background:#1f23400d}.bar nav a.on{background:#ffc928}.bar nav svg{width:18px;height:18px}"
 ".bar nav .gearB{display:grid;place-items:center;width:40px;height:40px;margin-inline-start:4px;padding:0;border:0;border-radius:999px;background:none;color:#1f2340;cursor:pointer}.bar nav .gearB:hover,.bar nav .gearB[aria-expanded=true]{background:#1f23400d}.bar nav .gearB svg{width:21px;height:21px;display:block}.bar nav .gearB:focus-visible{outline:2px solid #2fa6d8;outline-offset:2px}"
 ".bar nav a,.bar b{white-space:nowrap}@media (max-width:600px){.bar{padding:8px 10px}.bar small{display:none}.bar nav{gap:0}.bar nav a{padding:8px 8px;font-size:14px}.bar nav svg{display:none}.bar img{height:34px}.bar .brand{gap:7px}.bar nav a{padding:8px 6px}.bar nav .gearB{width:34px;height:34px;margin:0}.bar nav .gearB svg{display:block;width:20px;height:20px}}@media (max-width:384px){.bar{padding:8px 6px;gap:4px}.bar nav a{padding:8px 4px;font-size:13px}.bar .brand{gap:5px}.bar img{height:30px}.bar b{font-size:17px}.bar nav .gearB{width:30px}}")

KEY_HE={'C':'דו','D':'רה','E':'מי','F':'פה','G':'סול','A':'לה','B':'סי'}
def key_he(k): return KEY_HE[k[0]]+('♯' if k[1:]=='#' else '♭' if k[1:]=='b' else '')
REL_MIN={'C':'A','G':'E','D':'B','A':'F#','E':'C#','F':'D','Bb':'G','Eb':'C','Ab':'F'}
def key_full(k,minor): return (key_he(REL_MIN[k])+' מינור') if minor else (key_he(k)+' מז׳ור')
def note_names(notes):
    used=sorted({(n['d'],n['a']) for n in notes});return ' · '.join(dict.fromkeys(nm({'d':d,'a':a}) for d,a in used))
G=open('beta/game.js').read()
EAR=G[G.index('//EAR —'):G.index('\n//EAR-END')]
PIANOJS=G[G.index('//PIANO —'):G.index('\n//PIANO-END')]
ACCTJS=G[G.index('//ACCOUNT —'):G.index('//ACCOUNT-END')]   # 'החשבון שלי' (Mali 12.12), shared with the game — goes into list.js   # the game's piano engine (Dec 2026, site setting piano2)   # the game's listening code, so the pages hear exactly like the game
def barstarts(v):   # where each bar starts (quarter notes) — only for songs that change their time signature, so the metronome stresses the right beat
    if not any(n.get('ts') for n in v['notes']) and not v.get('mc'):return None
    q=0;out=[]
    for n in v['notes']:
        if n['bar']:out.append(round(q,3))
        q+=n['b']+n['r']
    return out
def pickup(v):   # length of an opening part-bar (quarter notes), 0 when the song starts on a full bar
    bar=v.get('bar') or (lambda a,b:a*4/b)(*map(int,v['m'].split('/')));q=0
    for i,n in enumerate(v['notes']):
        if i and n['bar']:break
        q+=n['b']+n['r']
    return 0 if abs(q-bar)<.01 or q>bar else round(q,3)
# key signatures by title, straight from beta/songs.js (the page data has no ks)
KSMAP=json.loads(subprocess.run(['node','-e',"global.window={};eval(require('fs').readFileSync('beta/songs.js','utf8').replace(/^const SONGS/m,'global.SONGS'));console.log(JSON.stringify(Object.fromEntries(SONGS.map(s=>[s.t,s.ks||0]))))"],capture_output=True,text=True,check=True).stdout)
FL7,SH7=[6,2,5,1,4,0,3],[3,0,4,1,5,2,6]   # degree (C=0) of each flat / sharp, in key-signature order
PNO_T=set(re.findall(r"t:'([^']+)'[^}]*?\bpno:1",open('beta/songs.js').read()))   # titles of the piano pieces
def level(v):
    """how hard a song is to read and play -> (score, label). Mali, 7.12 (second round, approved 8.12):
    different notes · sharps/flats IN THE KEY SIGNATURE + every note outside the key · range · biggest leap ·
    RHYTHM, weighted: eighths add, how much of the song is eighths adds more, sixteenths add a lot · dotted notes · length.
    Values are read as written on the page (the older songs are doubled there, and the reader reads the page).
    Borders: <13 מתחילים, <25 בינוני, else מתקדם (Mali: no advanced songs yet, maybe later)."""
    if v.get('lvo'):return (level({**v,'lvo':None})[0],v['lvo'])   # set by hand in songs.js (lv:), Mali 11.12
    ns=v['notes'];ks=KSMAP.get(v['t'],0)
    ms=[60+12*(n['d']//7)+[0,2,4,5,7,9,11][n['d']%7]+n['a'] for n in ns];bs=[n['b'] for n in ns]
    kacc=lambda d:-1 if ks<0 and d%7 in FL7[:-ks] else 1 if ks>0 and d%7 in SH7[:ks] else 0
    names={(n['d']%7,n['a']) for n in ns};chrom={(n['d']%7,n['a']) for n in ns if n['a']!=kacc(n['d'])}
    leap=max([abs(a-b) for a,b in zip(ms,ms[1:])] or [0]);N=len(bs)
    eighths=sum(b<1 for b in bs)/N;sixteenths=sum(b<.5 for b in bs)/N
    dotted=any(abs(b-x)<.01 for b in bs for x in (1.5,.75,.375))
    rhythm=(4 if sixteenths else 0)+(1.5 if eighths else 0)+eighths*5+sixteenths*8+(1 if dotted else 0)
    # repeats make reading harder (going back, finding the place again); 1st/2nd endings even more (Mali, 9.12). Length = notes as PLAYED.
    reps=sum(1 for n in ns if n.get('rep'));endings=any(n.get('vo') for n in ns);played=len(v.get('seq') or ns)
    sc=len(names)*.6+abs(ks)*1.2+len(chrom)*1.5+(max(ms)-min(ms))/4+leap/4+rhythm+played/40+reps*1.5+(2 if endings else 0)+max(0,played-120)/40
    if v['t'] in PNO_T:sc+=12   # a piano piece (two hands, two staves) is read on both staves at once — Mali 10.12: גימנופדי = מתקדם
    return round(sc,1),('מתחילים' if sc<13 else 'בינוני' if sc<25 else 'מתקדם')
MID=lambda d,a:60+12*(d//7)+[0,2,4,5,7,9,11][d%7]+a
def upper(v,n):   # a trill's upper note: the next note of the scale (key signature of the song; F# -> G, G -> A)
    ks=v.get('ks',0);d=n['d']+1;L=d%7
    return MID(d,1 if ks>0 and L in [3,0,4,1,5,2,6][:ks] else -1 if ks<0 and L in [6,2,5,1,4,0,3][:-ks] else 0)
# RECORDER (חלילית, Mali 11.12, switch recorder): which of a song's keys suits a soprano recorder best.
# Written range דו–רה גבוה (C4–D6). Hard for beginners: דו♯ / מי♭ low (half holes) — such a key is never chosen; also counted:
# other sharps/flats (forked fingerings), the top notes from מי high up (thumb half-hole), low דו. Lowest score wins; a tie keeps the page's own order.
INSTR=json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'instruments.json')))   # instrument ranges (Mali 12.12), written notes
def pmid(x):   # 'C#4' → 61
    import re as _r;m=_r.match(r'([A-G])(#|b)?(-?\d)',x);return 12*(int(m[3])+1)+[0,2,4,5,7,9,11]['CDEFGAB'.index(m[1])]+{'#':1,'b':-1}.get(m[2] or '',0)
RF=[pmid(x) for x in INSTR['recorder']['full']];RE=[pmid(x) for x in INSTR['recorder']['easy']]   # full C4–D6, easy E4–D5
def rec_score(v):
    m={MID(n['d'],n['a']) for n in v['notes']}
    if not m or min(m)<RF[0] or max(m)>RF[1] or m&{61,63}:return None   # outside the recorder / low דו♯, מי♭ (half holes): never
    s=3*(60 in m)+(62 in m)   # low דו (all 8 holes) is hard, low רה a little
    s+=sum(2 if x<=79 else 3 for x in m if x>RE[1])   # above רה5 the thumb half-hole starts (Mali 12.12: keep songs low enough... but not too low)
    s+=sum(3 if x%12 in (3,8) else 1 for x in m if x<=RE[1] and x%12 in (1,3,6,8,10))   # sharps/flats: פה♯, סי♭, דו♯5 a fork / easy; סול♯, מי♭5 hard
    return s
def rec_level(v,title):
    """recorder level (Mali 12.12: a second way to score, with the RANGE weighted higher, for the recorder page). Written notes, easy = E4–D5 (dev/instruments.json).
    low: low דו / רה, and how much of the song sits there · high: every note above רה5 (thumb half-hole), more the higher, and how much of the song sits there ·
    forks: פה♯ סי♭ דו♯5 / סול♯ מי♭5 · span past an octave · then reading: rhythm, leaps, length, repeats (as in level())."""
    ns=v['notes'];ms=[MID(n['d'],n['a']) for n in ns];bs=[n['b'] for n in ns];N=len(ms);u=set(ms)
    low=3*(60 in u)+(62 in u)+8*sum(m<RE[0] for m in ms)/N
    high=sum(2 if m<=76 else 3 if m<=79 else 4 for m in u if m>RE[1])+10*sum(m>RE[1] for m in ms)/N
    fork=sum(3 if m%12 in (3,8) else 1.5 for m in u if m%12 in (1,3,6,8,10))
    span=max(0,max(ms)-min(ms)-12)/2
    ks={'C':0,'G':1,'D':2,'A':3,'E':4,'F':-1,'Bb':-2,'Eb':-3,'Ab':-4}.get((v.get('k') or '').rstrip('+-'),KSMAP.get(title,0)) if v.get('k') else KSMAP.get(title,0)
    tonic=ks*7%12;scale={(tonic+x)%12 for x in (0,2,4,5,7,9,11)}
    sig=abs(ks)+1.5*len({m%12 for m in u if m%12 not in scale})   # reading: sharps/flats in the key signature + notes outside the key (Mali 12.12: אדון הסליחות, 2 flats + a sharp)
    eighths=sum(b<1 for b in bs)/N;sixteenths=sum(b<.5 for b in bs)/N;dotted=any(abs(b-x)<.01 for b in bs for x in (1.5,.75,.375))
    rhythm=(4 if sixteenths else 0)+(1.5 if eighths else 0)+eighths*5+sixteenths*8+(1 if dotted else 0)
    leap=max([abs(a-b) for a,b in zip(ms,ms[1:])] or [0]);played=len(v.get('seq') or ns)
    read=rhythm+leap/4+played/40+sum(1 for n in ns if n.get('rep'))*1.5+(2 if any(n.get('vo') for n in ns) else 0)
    sc=round(low+high+fork+span+sig+read,1)
    return sc,('מתחילים' if sc<REC_LV[0] else 'בינוני' if sc<REC_LV[1] else 'מתקדם')
REC_LV=(9,18)
def rec_key(s):   # → (key id as on the tabs, Hebrew key name) or None when no key suits / a piano piece
    if s.get('pno') or s['t'] in REC_NO:return None
    KS=[v for v in s['vars'] if not v.get('short') and not v.get('mid')]
    sc=[(rec_score(v),i) for i,v in enumerate(KS)];sc=[x for x in sc if x[0] is not None and x[0]<=REC_MAX]
    if not sc:return None
    if s['t'] in REC_FIX:return next((v['k'] or '') for v in KS if (v['k'] or '')==REC_FIX[s['t']])   # chosen by hand
    v=KS[min(sc)[1]];return v['k'] or ''
REC_ICO='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M19.6 4.4L8 16" stroke="currentColor" stroke-width="3.2" stroke-linecap="round"/><path d="M8.9 14.3l1.3 1.3-4.9 5.7-2.6-2.6z" fill="currentColor"/><path d="M18.4 3.2l2.4 2.4" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/><circle cx="15.6" cy="8.4" r=".8" fill="#fff"/><circle cx="13.4" cy="10.6" r=".8" fill="#fff"/><circle cx="11.2" cy="12.8" r=".8" fill="#fff"/></svg>'
REC_MARK=f'<span class="rec" data-feature="recorder" title="הסולם שמתאים לחלילית">{REC_ICO}<span class="sr">· מתאים לחלילית</span></span>'
# the recorder fingering tables at the bottom of halilit.html (Mali 12.12: no playing tips, two tables — baroque + German).
# holes top→bottom: thumb (back), 1-2-3 left hand, 4-5-6-7 right hand; 1 = closed. Tap a fingering to hear the note (soft tone, an octave up like a soprano recorder).
# two tables (Mali 12.12): baroque and German. 'h' = thumb half-hole (from מי5 up). Sources: wfg.woodwind.org/recorder (basic charts, English vs German models), musicplay.ca
# (B / G letter under the thumb hole). Only פה, פה♯ (low and high) differ between the two systems.
REC_B=[(0,0,'11111111'),(1,0,'11111110'),(2,0,'11111100'),(3,0,'11111011'),(3,1,'11110110'),(4,0,'11110000'),(5,0,'11100000'),(6,-1,'11011000'),(6,0,'11000000'),
       (7,0,'10100000'),(7,1,'01100000'),(8,0,'00100000'),(9,0,'h1111100'),(10,0,'h1111010'),(10,1,'h1110100'),(11,0,'h1110000'),(12,0,'h1100000')]
REC_G={(3,0):'11111000',(3,1):'11110111',(10,0):'h1111000',(10,1):'h1110101'}
NOTE_COL=['#e5483f','#f28c28','#f2c21b','#3fae5a','#2fa6d8','#7e57c2','#e35d9c']
def fing_svg(d,a,h,label=None,diff=False):
    E=html.escape;g=7;base=46   # staff: bottom line (מי) at y=base, 7px between lines
    st=''.join(f'<line x1="4" x2="52" y1="{base-i*g}" y2="{base-i*g}"/>' for i in range(5))
    y=base-(d-2)*g/2;led=f'<line class="lg" x1="19" x2="37" y1="{base+g}" y2="{base+g}"/>' if d==0 else ''
    acc=f'<text x="15" y="{y+4.5}">{"♯" if a>0 else "♭"}</text>' if a else ''
    head=f'<ellipse cx="28" cy="{y}" rx="4.6" ry="3.5" transform="rotate(-20 28 {y})" fill="{NOTE_COL[d%7]}"/>'
    holes='';yy=78
    for i,c in enumerate(h):
        cx=20 if i==0 else 28
        if i==4:yy+=6
        r=4.4 if i else 3.6
        holes+=(f'<circle cx="{cx}" cy="{yy}" r="{r}" class="o"/><path d="M{cx} {yy-r}a{r} {r} 0 0 0 0 {2*r}z" class="hf"/>' if c=='h' else f'<circle cx="{cx}" cy="{yy}" r="{r}" class="{"c" if c=="1" else "o"}"/>');yy+=13
    m=MID(d,a)
    return (f'<button type="button" class="fg" data-m="{m+12}" {' data-diff="1"' if diff else ''} aria-label="{E(nm({"d":d,"a":a}))}{" גבוה" if d>=7 else ""} – {"".join("סגור " if c=="1" else "חצי " if c=="h" else "פתוח " for c in h).strip()}">'
            f'<svg viewBox="0 0 56 196" aria-hidden="true"><g class="st">{st}{led}</g>{acc}{head}<rect class="bd" x="21" y="70" width="14" height="{yy-70}" rx="7"/>{holes}</svg>'
            f'<b style="--c:{NOTE_COL[d%7]}">{E(label or nm({"d":d,"a":a}))}{"<sup>↑</sup>" if d>=7 else ""}</b></button>')
REC_GUIDE=('<section class="rg" id="guide" aria-labelledby="gH"><h2 id="gH" style="--c:#b08d57">טבלת אצבועים לחלילית</h2>'
 '<p class="leg"><i class="c"></i> סגור <i class="o"></i> פתוח <i class="h"></i> חצי חור · העיגול הקטן משמאל הוא החור שמאחור (אגודל) · ↑ = התו הגבוה · לחיצה על אצבוע משמיעה את התו</p>'
 '<p class="which">יש שני סוגי חליליות. על רוב החליליות כתובה מאחור, מתחת לחור של האגודל, האות <b dir="ltr">B</b> (בארוקית) או <b dir="ltr">G</b> (גרמנית). ההבדל הוא רק בפה ובפה♯.</p>'
 '<h3>חלילית בארוקית <small dir="ltr">(B)</small></h3><div class="fgs">'+''.join(fing_svg(d,a,h) for d,a,h in REC_B)+'</div>'
 '<h3>חלילית גרמנית <small dir="ltr">(G)</small></h3><div class="fgs">'+''.join(fing_svg(d,a,REC_G.get((d,a),h),diff=(d,a) in REC_G) for d,a,h in REC_B)+'</div>'
 '<p class="leg2"><i></i> אצבוע שונה מהחלילית הבארוקית</p></section>')
REC_CSS="""
.song[hidden],main section[data-hol][hidden]{display:none!important}
.glink{color:#1a6f9a;font-weight:600;text-decoration:none;font-size:16px}.glink:hover{text-decoration:underline}
.rg{margin:44px 0 10px;padding-top:22px;border-top:1px solid #1f234014}.rg h2{margin:0 0 12px}.rg h3{font-size:19px;margin:22px 0 4px}
.leg{margin:0 0 12px;font-size:14px;color:#1f2340b3}.leg i{display:inline-block;width:11px;height:11px;border-radius:50%;vertical-align:-1px;margin-inline-start:6px}.leg i.c{background:#1f2340}.leg i.o{background:#fff;box-shadow:inset 0 0 0 1.5px #1f2340}.leg i.h{background:linear-gradient(90deg,#1f2340 50%,#fff 50%);box-shadow:inset 0 0 0 1.5px #1f2340}
.which{margin:0 0 6px;font-size:15px;line-height:1.6}.rg h3 small{font-weight:500;color:#1f2340b8;font-size:15px}.fg circle.o+path.hf{fill:#1f2340}.fg b sup{font-size:10px;margin-inline-start:1px}
.fg[data-diff]{box-shadow:0 0 0 2px #b08d5799,0 1px 6px #1f234014}.leg2{margin:10px 0 0;font-size:14px;color:#1f2340b3}.leg2 i{display:inline-block;width:14px;height:14px;border-radius:4px;box-shadow:0 0 0 2px #b08d5799;vertical-align:-2px;margin-inline-end:4px}
.fgs{direction:ltr;display:grid;grid-template-columns:repeat(auto-fill,minmax(72px,1fr));gap:8px}
.fg{border:0;background:#fff;border-radius:12px;box-shadow:0 1px 6px #1f234014;padding:8px 4px 6px;cursor:pointer;display:flex;flex-direction:column;align-items:center;gap:2px;font:inherit;color:inherit;transition:box-shadow .25s ease-in-out,transform .25s ease-in-out}
.fg:hover{box-shadow:0 4px 14px #1f234024}.fg.on{transform:translateY(-2px);box-shadow:0 0 0 2px #b08d57}.fg:focus-visible{outline:2px solid #2fa6d8;outline-offset:2px}
.fg svg{width:56px;height:auto}.fg .st line{stroke:#1f234080;stroke-width:1}.fg text{font-size:12px;fill:#1f2340}
.fg .bd{fill:#f1e7d6}.fg circle.c{fill:#1f2340}.fg circle.o{fill:#fff;stroke:#1f2340;stroke-width:1.4}.fg b{font-size:15px;direction:rtl}
@media (max-width:600px){.fgs{grid-template-columns:repeat(4,1fr)}}
@media (prefers-reduced-motion:reduce){.fg{transition:none}}
</style><script>
var RS=null,RL=0;function rload(A){if(RL)return;RL=1;fetch('../../sounds/recorder-ms.json').then(function(r){return r.json()}).then(function(j){return Promise.all(j.d.map(function(u){return fetch(u).then(function(r){return r.arrayBuffer()}).then(function(x){return A.decodeAudioData(x)})})).then(function(b){RS={m:j.m,b:b}})}).catch(function(){})}
function rplay(A,m){var t=A.currentTime+.02,g=A.createGain();g.connect(A.destination);
if(RS){var i=0;RS.m.forEach(function(x,k){if(Math.abs(x-m)<Math.abs(RS.m[i]-m))i=k});var s=A.createBufferSource();s.buffer=RS.b[i];s.playbackRate.value=Math.pow(2,(m-RS.m[i])/12);
g.gain.setValueAtTime(.9,t);g.gain.setValueAtTime(.9,t+.9);g.gain.linearRampToValueAtTime(0,t+1.05);s.connect(g);s.start(t);s.stop(t+1.1);return}
var f=440*Math.pow(2,(m-69)/12),o=A.createOscillator(),o2=A.createOscillator(),g2=A.createGain();o.type='sine';o.frequency.value=f;o2.type='triangle';o2.frequency.value=f;g2.gain.value=.12;
g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(.22,t+.06);g.gain.setValueAtTime(.22,t+.55);g.gain.linearRampToValueAtTime(0,t+1.05);o.connect(g);o2.connect(g2);g2.connect(g);o.start(t);o2.start(t);o.stop(t+1.1);o2.stop(t+1.1)}
document.addEventListener('click',function(e){var b=e.target.closest&&e.target.closest('.fg');if(!b)return;
try{var A=window.__ac||(window.__ac=new (window.AudioContext||window.webkitAudioContext)());if(navigator.audioSession)navigator.audioSession.type='playback';A.resume();rload(A);rplay(A,+b.dataset.m)}catch(x){}
document.querySelectorAll('.fg.on').forEach(function(x){x.classList.remove('on')});b.classList.add('on');setTimeout(function(){b.classList.remove('on')},900)});
document.addEventListener('pointerdown',function(e){if(e.target.closest&&e.target.closest('.fgs')&&window.AudioContext){var A=window.__ac||(window.__ac=new AudioContext());rload(A)}},{once:true,passive:true});
</script><style>"""
REC_NO={'שיר ערש של ברהמס'}   # left out by hand (Mali 12.12: too hard for recorder — low דו / רה in C, high notes in F and G)
REC_FIX={'יום הולדת שמח':'C'}   # recorder key set by hand (Mali 12.12)
REC_MAX=8   # above this the song isn't offered for recorder
def midis(v): return [[MID(n['d'],n['a']),n['b']+n['r']]+([1 if n.get('fe') else 0,upper(v,n) if n.get('tr') else 0,MID(n['gr']['d'],n['gr']['a']) if n.get('gr') else 0] if n.get('fe') or n.get('tr') or n.get('gr') else []) for n in v['notes']]   # a 3rd item 1 = fermata (hold longer when listening); a 4th = a trill's upper note (Mali 11.12)
ICO_PLAY='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 18V5l12-2v13" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/><circle cx="6" cy="18" r="3" fill="currentColor"/><circle cx="18" cy="16" r="3" fill="currentColor"/></svg>'
ICO_MIC='<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="9" y="3" width="6" height="11" rx="3" fill="none" stroke="currentColor" stroke-width="2"/><path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21M9 21h6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>'
ICO_LISTEN='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.5v13a1 1 0 0 0 1.5.86l10.5-6.5a1 1 0 0 0 0-1.72L9.5 4.64A1 1 0 0 0 8 5.5z" fill="currentColor"/></svg>'
ICO_PAUSE='<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="6" y="5" width="4" height="14" rx="1" fill="currentColor"/><rect x="14" y="5" width="4" height="14" rx="1" fill="currentColor"/></svg>'
ICO_STOP='<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="6" y="6" width="12" height="12" rx="2" fill="currentColor"/></svg>'
ICO_METRO='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 3h6l4 18H5z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><path d="M12 15l5-8" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><path d="M7.5 15h9" stroke="currentColor" stroke-width="1.6"/></svg>'
ICO_DL='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 4v11m0 0l-4.5-4.5M12 15l4.5-4.5M5 19h14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>'
ICO_FS='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>'
ICO_FSX='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>'
ICO_PRINT='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 9V3h10v6M7 18H5a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2M7 14h10v7H7z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/></svg>'
def og_img(sid,P):   # the share card + the sheet picture (dev/song_images.py), only when they exist — Mali 9.12
    if not PICS:return ''
    d=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','beta','shirim','img');E=html.escape
    if not os.path.exists(os.path.join(d,f'{sid}-share.jpg')):return ''
    return (f'<meta property="og:image" content="{SITE}shirim/img/{sid}-share.jpg"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630">'
            f'<meta property="og:image:alt" content="{E(P["h1"])}"><meta name="twitter:card" content="summary_large_image">\n')
PIECE_DIR=os.path.join(os.path.dirname(os.path.abspath(__file__)),'pieces')
def piece(sid,s):   # a piano piece (songs.js pno:1, Mali 10.12): the sheet = two staves drawn by dev/piano_sheet.js, the page plays both hands
    if not s.get('pno'):return None
    sys.path.insert(0,PIECE_DIR);import piece as PC
    f=os.path.join(PIECE_DIR,sid+'.json');D=json.load(open(f));bars=D['bars'];ks=KSMAP.get(s['t'],0)
    draw=lambda per,W:subprocess.run(['node',os.path.join(os.path.dirname(PIECE_DIR),'piano_sheet.js'),f,str(per),str(W),str(ks),s['m'],P_TEMPO.get(sid,'')],capture_output=True,text=True,check=True,env={**os.environ,'STYLE':'mid'}).stdout   # 'mid' look: between the first try and the song pages (Mali 10.12)
    barLen=s.get('bar') or (lambda a,b:a*4/b)(*map(int,s['m'].split('/')))
    return {'wide':draw(4,520),'narrow':draw(2,330),'z8':draw(8,940),'z6':draw(6,720),'z5':draw(5,620),'z3':draw(3,430),'z1':draw(1,230),'prt':draw(6,800),**PC.play(bars,barLen,D.get('marks',[]))}   # z* = the size ladder (Mali 10.12: piano pieces get − גודל + too)
def hands2(sid,s):   # a one-line song that also has a two-hands piano version (dev/pieces/<id>-2h.json) → an extra tab 'שתי ידיים' on its page (Mali 11.12, minuet; switch hands2)
    f=os.path.join(PIECE_DIR,sid+'-2h.json')
    if s.get('pno') or not os.path.exists(f):return None
    return piece(sid+'-2h',{**s,'pno':1})
P_TEMPO={'gymnopedie-1':'Lent et douloureux — לאט ובעצב'}   # the tempo over the first line: Satie wrote 'Lent et douloureux'; Mali 10.12: keep Satie's words + a Hebrew translation
def page(sid,P,s,more=''):
    PN=piece(sid,s)
    if PN:
        for v in s['vars']:
            v.update(sheet=PN['wide'],sheet2=PN['narrow'],sheet2n=PN['narrow'],tab='',tab2='',z8=PN['z8'],z6=PN['z6'],z5=PN['z5'],z3=PN['z3'],z1=PN['z1'],**{k:'' for k in ('zt8','zt6','zt5','zt3','zt1')})
    names=note_names(s['notes']);V=s['vars'];multi=len(V)>1;minor='מינור' in P.get('key','')
    for v in V:v['id']=(v['k'] or '')+('~s' if v.get('short') else '~m' if v.get('mid') else '')
    KS=[v for v in V if not v.get('short') and not v.get('mid')]   # one per key
    HASMK=any(' mk"' in (v.get('sheet') or '') for v in V)   # trill / slurs / staccato on the page → the סימני ביצוע switch (Mali 11.12)
    LVH=dict(zip(['s','m','f'] if s.get('sm') else ['s','f'],s['lv'].split(','))) if s.get('lv') else {}
    LV={(ver:='s' if v.get('short') else 'm' if v.get('mid') else 'f'):level({**v,'t':s['t'],'lvo':LVH.get(ver)})[1] for v in V[::-1]}   # level of the short / the full version (first key)
    if s.get('game',1) and LV.get('f')=='מתקדם' and not s.get('gmax') and not s.get('pno'):print(f'WARNING {sid}: מתקדם but in the game — Mali 11.12: advanced is not for the game → songs.js game:0, or gmax:1 (the game gets the short/middle version)')
    if not s.get('pno') and os.path.exists(os.path.join(PIECE_DIR,sid+'-2h.json')):sc=level({**KS[0],'t':s['t']})[0]+12;LV['h']='מתחילים' if sc<13 else 'בינוני' if sc<25 else 'מתקדם'   # two hands: the full melody + both staves (as a piano piece)
    lv0=LV['s'] if s.get('sh') else level(s)[1];ADV=lv0=='מתקדם'   # the version the page opens on: advanced = no colours, no note names by default (Mali 9.12)
    NOCOL=ADV or (MIDMONO and lv0=='בינוני')   # intermediate = note names but no colours (Mali 9.12, features.json site.midmono)
    H2=hands2(sid,s)
    verrow2=('<div class="vwrap" data-feature="hands2"><div class="vtabs htabs" role="group" aria-label="גרסה"><button type="button" data-h="" class="on">מנגינה</button><button type="button" data-h="2">שתי ידיים</button></div></div>') if H2 and not s.get('sh') else ''
    verrow=('<div class="vwrap" data-feature="versions"><div class="vtabs" role="group" aria-label="גרסה"><button type="button" data-v="s" class="on">קצר</button>'+('<button type="button" data-v="m">בינוני</button>' if s.get('sm') else '')+'<button type="button" data-v="">מלא</button></div></div>') if s.get('sh') else ''
    if H2 and s.get('sh'):verrow=verrow.replace('מלא</button>','מלא</button><button type="button" data-h="2" data-feature="hands2">שתי ידיים</button>')   # three versions in one row (Mali 11.12, minuet)
    # several keys (switch songkeys): every key's sheet is in the page, the chosen one shows; ?key=G opens that one
    rk=rec_key(s)   # the key that suits a recorder (חלילית) gets a small recorder mark on its tab (Mali 11.12)
    keyrow=('<div class="ktabs noprint" data-feature="songkeys" role="group" aria-label="סולם">'+''.join(f'<button type="button" data-k="{v["k"]}"{" class=on" if i==0 else ""}>{key_full(v["k"],minor)}{REC_MARK if (v["k"] or "")==rk else ""}</button>' for i,v in enumerate(KS))+'</div>') if len(KS)>1 else ''
    # phone: a second layout for note names OFF, only where it differs (lines keep 2 bars; with names on, crowded bars get a line each) — Mali 9.12, לרגו
    nar=lambda v:(f'<div class="narrow nt wn">{v["sheet2"]}</div><div class="narrow nt xn">{v["sheet2n"]}</div>' if v['sheet2n']!=v['sheet2'] else f'<div class="narrow nt">{v["sheet2"]}</div>')
    first=f'<div class="kv" data-k="{V[0]["id"]}"><div class="wide nt">{V[0]["sheet"]}</div>{nar(V[0])}</div>'
    if PN:first=first[:-6]+f'<div class="prt nt">{PN["prt"]}</div></div>'   # print / PDF: 6 bars a line (13 lines, 3 pages) (Mali 10.12: no wasted room on paper)
    sheets=''.join(f'<div class="kv" data-k="{v["id"]}"{"" if i==0 else " hidden"}><div class="wide nt">{v["sheet"]}</div>{nar(v)}<div class="wide tb" data-feature="tabs">{v["tab"]}</div><div class="narrow tb" data-feature="tabs">{v["tab2"]}</div></div>' for i,v in enumerate(V))
    kdata=json.dumps({v['id']:{'n':midis(v),'names':note_names(v['notes']),'key':(P.get('key','') if (v['k'] or '')==(V[0]['k'] or '') else key_full(v['k'],minor))} for v in V},ensure_ascii=False) if multi else '{}'
    if H2:sheets+=f'<div class="kv h2v" data-k="2h" hidden><div class="wide nt">{H2["wide"]}</div><div class="narrow nt">{H2["narrow"]}</div><div class="prt nt">{H2["prt"]}</div></div>'
    SHEETS[sid]=sheets
    ZOOM[sid]=''.join(f'<div class="kz" data-k="{v["id"]}"><div class="s8 nt">{v["z8"]}</div><div class="s8 tb" data-feature="tabs">{v["zt8"]}</div><div class="s6 nt">{v["z6"]}</div><div class="s6 tb" data-feature="tabs">{v["zt6"]}</div><div class="s5 nt">{v["z5"]}</div><div class="s5 tb" data-feature="tabs">{v["zt5"]}</div><div class="s3 nt">{v["z3"]}</div><div class="s1 nt">{v["z1"]}</div><div class="s3 tb" data-feature="tabs">{v["zt3"]}</div><div class="s1 tb" data-feature="tabs">{v["zt1"]}</div></div>' for v in V)
    if H2:ZOOM[sid]+=f'<div class="kz" data-k="2h">'+''.join(f'<div class="s{z} nt">{H2["z"+z]}</div>' for z in ('8','6','5','3','1'))+'</div>'
    url=f'{SITE}shirim/{sid}/'
    # paths are written so build_main ('../../../' -> '../../') and site_pages ('"../../' -> '"/ma-hatav/') can fix them like the rest of the page
    pagedata=json.dumps({'id':sid,'bpm':s['bpm'],'meter':s['m'],'bar':s.get('bar'),'pk':pickup(s),'bs':barstarts(s),'notes':PN['notes'] if PN else midis(s),**({'pn':PN['pn'],'mt':PN['mt'],'oq':PN['oq'],'end':PN['end']} if PN else {}),**({'h2':{k:H2[k] for k in ('pn','mt','oq','end','oseq','mseq') if k in H2}} if H2 else {}),'seq':s.get('seq'),'kd':json.loads(kdata),'k0':V[0]['k'] or '','sh':1 if s.get('sh') else 0,'sm':1 if s.get('sm') else 0,'gmax':1 if s.get('gmax') else 0,'mk':1 if HASMK else 0,'lv':LV,'mm':1 if MIDMONO else 0,'p2':1 if PIANO2 else 0,'jp':1 if JUMP else 0,'root':'../../../','game':'../../','more':f'../sheets/{sid}.html'},ensure_ascii=False)
    ld=json.dumps({"@context":"https://schema.org","@type":"MusicComposition","name":s['t'],"inLanguage":"he","composer":{"@type":"Person","name":"לחן עממי"} if 'עממי' in s['c'] else None,
        "musicalKey":P.get('key'),"url":url,"image":f'{SITE}shirim/img/{sid}.png' if PICS and os.path.exists(os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','beta','shirim','img',f'{sid}.png')) else None,"isPartOf":{"@type":"WebSite","name":"רה דיאז","url":SITE,"publisher":{"@type":"Organization","name":"רה דיאז"}}},ensure_ascii=False)
    ld=json.dumps({k:v for k,v in json.loads(ld).items() if v is not None},ensure_ascii=False)
    E=html.escape
    return f'''<!doctype html>
<html lang="he" dir="rtl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="robots" content="noindex">
<title>{E(P['title'])}</title>
<meta name="description" content="{E(P['description'])}">
<link rel="canonical" href="{url}">
<meta name="tavli-song" content="{E(s['t'])}">
{og_img(sid,P)}<meta property="og:title" content="{E(P['title'])}"><meta property="og:description" content="{E(P['description'])}"><meta property="og:url" content="{url}"><meta property="og:type" content="article">
<link rel="icon" type="image/png" sizes="32x32" href="../../../favicon-clef-32.png"><link rel="apple-touch-icon" href="../../../apple-touch-icon-clef.png">
<link rel="preconnect" href="https://fonts.googleapis.com"><link href="https://fonts.googleapis.com/css2?family=Rubik:wght@400;500;700&display=swap" rel="stylesheet">
<script type="application/ld+json">{ld}</script>
<style>
*{{box-sizing:border-box}}body{{margin:0;font-family:Rubik,system-ui,sans-serif;color:#1f2340;background:#f4f7fb;line-height:1.6}}
{NAV_CSS}
main{{max-width:860px;margin:0 auto;padding:22px 18px 40px}}
h1{{font-size:clamp(26px,5vw,36px);line-height:1.15;margin:8px 0 4px}}.sub{{margin:0 0 14px;color:#1f2340c4}}
.play{{background:#ffc928;color:#1f2340}}.print{{background:#fff;color:#1f2340;box-shadow:inset 0 0 0 2px #1f234026}}
.sheet{{background:#fff;border-radius:16px;padding:14px 12px;box-shadow:0 2px 14px #1f234012}}
h2{{font-size:21px;margin:28px 0 8px}}
.notes{{font-weight:500}}.lyrics p{{font-size:18px;line-height:1.9;margin:0}}.yt{{position:relative;aspect-ratio:16/9;border-radius:14px;overflow:hidden;background:#1f234010}}.yt iframe{{position:absolute;inset:0;width:100%;height:100%;border:0}}.video .by{{margin:0 0 8px;opacity:.7}}footer{{margin-top:44px;border-top:1px solid #1f234014;background:#fff}}.fi{{max-width:900px;margin:0 auto;padding:22px 18px 28px;display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:12px 28px}}.fl{{display:flex;flex-wrap:wrap;gap:6px 22px}}.fl a{{color:#1f2340;text-decoration:none;font-weight:500;font-size:15px;transition:color .2s}}.fl a:hover{{color:#2fa6d8}}.fc{{margin:0;font-size:13px;opacity:.75}}
.game{{position:fixed;inset:0;z-index:10;background:#f4f7fb;display:flex;flex-direction:column}}.game[hidden]{{display:none}}.game iframe{{border:0;width:100%;flex:1;display:block}}
.close{{flex:none;font:600 14px Rubik,system-ui,sans-serif;border:0;padding:8px 16px;background:#1f2340;color:#fff;cursor:pointer;text-align:left}}
.lvl{{display:inline-block;margin-inline-start:8px;padding:2px 11px;border-radius:999px;font-size:13px;font-weight:600;vertical-align:1px;background:#e7f5ec;color:#1e7a45}}.lvl.lv1{{background:#fff4d6;color:#8a6100}}.lvl.lv2{{background:#fde8e6;color:#b23a2e}}
.mono .nh,.mono .nn,.mono .fret{{fill:#1f2340}}   /* no colours: note heads, their names and the tab numbers all go dark */.sheet{{position:relative}}.mark{{position:absolute;width:26px;margin-left:-13px;border-radius:9px;background:#2fa6d833;pointer-events:none;transition:left .08s linear,top .15s}}.mark.follow{{background:#ffc92866;transition:left .25s cubic-bezier(.45,0,.2,1),top .3s cubic-bezier(.45,0,.2,1),background .2s}}.mark.miss{{background:#e5483f40}}.mark.cue{{background:#2fa6d855}}.sheet.jp svg{{cursor:pointer}}.cta .follow.on{{background:#ffc928;color:#1f2340}}.trsel{{margin-top:10px;display:flex;align-items:center;gap:10px;flex-wrap:wrap}}.trsel[hidden]{{display:none}}.heard{{font-weight:600;min-width:3em;opacity:.8}}.mark[hidden]{{display:none}}.nonames .nn{{display:none}}
.more{{max-width:860px;margin:0 auto;padding:6px 18px 30px;color:#1f2340}}
.more h2,.more h3{{font-size:13px;font-weight:500;letter-spacing:.02em;margin:0 0 6px;color:#1f2340b0}}.more h3{{margin-top:22px}}
.more .ml{{display:flex;flex-direction:column}}
.ms{{display:flex;align-items:baseline;gap:9px;padding:5px 0;color:#1f2340b3;text-decoration:none;font-size:15px;line-height:1.35;transition:color .15s}}
.ms:before{{content:"";flex:none;width:6px;height:6px;border-radius:50%;background:var(--c);opacity:.55;transform:translateY(-2px)}}
.ms:hover{{color:#1f2340}}.ms:hover b{{text-decoration:underline;text-underline-offset:3px;text-decoration-color:#1f234040}}.ms b{{font-weight:500}}.ms span{{display:none}}
.ms.next{{font-size:17px;color:#1f2340}}.ms.next b{{font-weight:600}}.ms.next:after{{content:"←";font-size:15px;opacity:.45;margin-inline-start:4px}}
@media (max-width:1259px){{.more>div{{border-top:1px solid #1f234014;padding-top:18px}}.more .ml{{display:grid;grid-template-columns:repeat(auto-fill,minmax(170px,1fr));column-gap:18px}}.ms.next{{grid-column:1/-1}}}}
@media (max-width:600px){{.more{{padding:6px 12px 26px}}}}
@media (min-width:1260px){{.more{{position:absolute;top:104px;bottom:0;right:max(16px,calc(50% - 430px - 230px));width:190px;padding:0}}.more>div{{position:sticky;top:86px;opacity:.92;transition:opacity .2s}}.more>div:hover{{opacity:1}}body{{position:relative}}}}
.tools{{margin:18px 0 16px;display:flex;flex-direction:column;gap:12px}}
.cta{{display:flex;flex-wrap:wrap;gap:8px;align-items:stretch}}
.cta a,.cta button{{display:inline-flex;align-items:center;justify-content:center;gap:8px;font:500 16px Rubik,system-ui,sans-serif;border:0;border-radius:12px;padding:11px 18px;cursor:pointer;text-decoration:none;color:#1f2340;transition:background .15s,box-shadow .15s}}
.cta svg{{width:18px;height:18px;flex:none}}
.play{{background:#ffc928;font-weight:600!important;padding-inline:22px!important}}.play:hover{{background:#ffbf00}}
.sec{{background:#fff;box-shadow:0 1px 3px #1f234014,inset 0 0 0 1px #1f23401f}}.sec:hover{{box-shadow:0 1px 3px #1f234014,inset 0 0 0 1px #1f234040}}.sec.on{{background:#1f2340;color:#fff;box-shadow:none}}
.player{{display:flex;align-items:center;gap:10px;background:#fff;border-radius:18px;padding:10px 12px;box-shadow:0 1px 3px #1f234014,inset 0 0 0 1px #1f23401f;margin-top:6px}}
#listen{{flex:1;min-width:0;display:flex;align-items:center;gap:12px;border:0;background:none;padding:0;font:600 17px Rubik,system-ui,sans-serif;color:#1f2340;cursor:pointer;text-align:start}}
#listen svg{{width:48px;height:48px;padding:14px;border-radius:50%;background:#ffc928;flex:none;transition:background .15s}}#listen:hover svg{{background:#ffbf00}}#listen.on svg{{background:#1f2340;color:#fff}}#listen:focus-visible svg{{outline:2px solid #2fa6d8;outline-offset:2px}}
.rate{{border:0;border-radius:999px;background:#1f2340;color:#fff;font:600 13px Rubik,system-ui,sans-serif;padding:6px 10px;min-width:50px;cursor:pointer;flex:none}}
.ib{{position:relative;display:inline-flex;align-items:center;justify-content:center;gap:6px;min-width:40px;height:40px;border:0;border-radius:999px;background:#1f23400d;color:#1f2340;cursor:pointer;flex:none;padding:0 10px;font:500 14px Rubik,system-ui,sans-serif;transition:background .15s,color .15s}}.ib:hover{{background:#1f23401a}}
.ib svg{{width:19px;height:19px;flex:none}}.ib input{{position:absolute;opacity:0;pointer-events:none}}.ib:has(input:checked){{background:#2fa6d8;color:#fff}}.ib:has(input:focus-visible){{outline:2px solid #2fa6d8}}
.follow span{{display:none}}.follow.on,.follow.done{{background:#1f2340;color:#fff}}.follow.on span,.follow.done span{{display:inline}}@media (min-width:601px){{.follow span{{display:inline}}.follow{{padding:0 14px}}}}
.trsel{{margin-top:8px}}
.sheet.nonames .wide.nt .sys{{margin-bottom:-4.2%}}.sheet.nonames .narrow.nt .sys{{margin-bottom:-6.6%}}.skip{{position:absolute;inset-inline-start:12px;top:-60px;z-index:20;background:#1f2340;color:#fff;padding:10px 16px;border-radius:10px;font-weight:600;text-decoration:none}}.skip:focus{{top:10px}}#sheet:focus{{outline:none}}#sheet{{scroll-margin-top:84px}}.cfg{{display:flex;flex-wrap:wrap;gap:2px 16px;margin:12px 2px 0}}.cfg .chip{{padding-inline:2px}}
.krow{{display:flex;align-items:flex-end;gap:8px;margin-top:14px}}.ktabs{{display:flex;gap:3px}}.vwrap{{display:contents}}@media (max-width:600px){{.vwrap{{display:flex;justify-content:center;flex:0 0 100%;margin-bottom:6px}}}}.vtabs{{display:inline-flex;align-self:center;background:#1f23400f;border-radius:999px;padding:3px;margin-inline-end:6px}}.vtabs button{{border:0;background:none;border-radius:999px;padding:5px 13px;font:500 14px Rubik,system-ui,sans-serif;color:#1f2340b3;cursor:pointer}}.vtabs button.on{{background:#fff;color:#1f2340;font-weight:600;box-shadow:0 1px 3px #1f234029}}
.kact{{display:flex;gap:6px;margin-inline-start:auto;padding-bottom:6px}}.kgame,.kprint{{display:inline-flex;align-items:center;gap:7px;border:0;border-radius:999px;padding:7px 14px;font:600 14px Rubik,system-ui,sans-serif;text-decoration:none;color:#1f2340;cursor:pointer;white-space:nowrap}}
.kgame{{background:#ffc928}}.kgame:hover{{background:#ffbf00}}.kprint{{background:#fff;font-weight:500;box-shadow:inset 0 0 0 1px #1f23401f}}.kprint:hover{{box-shadow:inset 0 0 0 1px #1f234040}}.kgame svg,.kprint svg{{width:16px;height:16px;flex:none}}.ktabs button{{font:500 14px Rubik,system-ui,sans-serif;border:0;border-radius:12px 12px 0 0;padding:9px 15px;background:#1f23400d;color:#1f2340bf;cursor:pointer;white-space:nowrap}}.ktabs button:hover{{color:#1f2340}}.ktabs button.on{{background:#fff;color:#1f2340;font-weight:600;cursor:default}}.ktabs button:focus-visible{{outline:2px solid #2fa6d8;outline-offset:-2px}}.ktabs .rec{{display:inline-flex;vertical-align:-3px;margin-inline-start:6px;color:#b08d57}}.ktabs .rec svg{{width:16px;height:16px}}.sr{{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap}}
.sheet.kt{{border-top-right-radius:0}}.krow+.sheet{{margin-top:0!important}}
.cta{{margin-top:14px}}
.panel{{background:#fff;border-radius:14px;box-shadow:0 1px 3px #1f234014,inset 0 0 0 1px #1f23401f;padding:4px 10px}}
.prow{{display:flex;flex-wrap:wrap;align-items:center;gap:4px 14px;padding:5px 0}}.prow+.prow{{border-top:1px solid #1f234014}}.prow .chip{{padding-inline:4px}}
.lbl{{font-size:14px;color:#1f2340b3}}
.kv[hidden]{{display:none}}
.pno [data-feature=tabs],.pno:not(.h2) [data-feature=metro],.pno .cfg .chip:not(.pmk),.pmk{{display:none!important}}.pno .cfg .pmk{{display:inline-flex!important}}.sheet.nomarks .mk{{display:none}}.hasmk .cfg .pmk{{display:inline-flex!important}}.prt{{display:none}}@media print{{.pno .kv>div{{display:none!important}}.pno .kv>.prt{{display:block!important}}}}.pno .sheet.nonames .sys{{margin-bottom:0!important}}   /* piano pieces (two staves), Mali 10.12 */
.h2 .ktabs,.h2 .cfg .pmk{{display:none!important}}.h2 .cfg .htabs{{display:flex!important}}
.keysel{{gap:8px;cursor:default}}.seg{{display:inline-flex;background:#1f234014;border-radius:999px;padding:2px}}
.seg button{{font:500 14px Rubik,system-ui,sans-serif;border:0;border-radius:999px;padding:3px 11px;background:none;color:#1f2340b3;cursor:pointer;white-space:nowrap;transition:background .15s,color .15s}}
.seg button:hover{{color:#1f2340}}.seg button.on{{background:#2fa6d8;color:#fff}}.seg button:focus-visible{{outline:2px solid #2fa6d8;outline-offset:1px}}
.chip{{display:inline-flex;align-items:center;gap:7px;font-size:14px;padding:6px 11px 6px 12px;border-radius:999px;cursor:pointer;color:#1f2340b3;user-select:none}}
.chip input{{position:absolute;opacity:0;pointer-events:none}}.chip i{{width:28px;height:16px;border-radius:9px;background:#1f234026;position:relative;transition:background .15s;flex:none}}
.chip i::after{{content:"";position:absolute;top:2px;right:2px;width:12px;height:12px;border-radius:50%;background:#fff;transition:right .15s;box-shadow:0 1px 2px #0003}}
.chip input:checked+i{{background:#2fa6d8}}.chip input:checked+i::after{{right:14px}}.chip input:focus-visible+i{{outline:2px solid #2fa6d8;outline-offset:2px}}
.pbar{{position:fixed;left:50%;bottom:max(14px,env(safe-area-inset-bottom));transform:translateX(-50%);z-index:5;display:flex;align-items:center;gap:8px;background:#1f2340;color:#fff;border-radius:999px;padding:6px 8px 6px 14px;box-shadow:0 8px 24px #1f234040}}.pbar[hidden]{{display:none}}.pbar button{{display:inline-flex;align-items:center;gap:6px;border:0;border-radius:999px;padding:8px 14px;font:600 15px Rubik,system-ui,sans-serif;cursor:pointer;background:#ffffff1a;color:#fff}}.pbar button:first-child{{background:#ffc928;color:#1f2340}}.pbar svg{{width:16px;height:16px}}.pbar small{{opacity:.6;font-size:12px;padding:0 6px}}@media (hover:none){{.pbar small{{display:none}}}}.sheet:not(.tabs) .tb,.sheet.tabs .nt{{display:none!important}}.narrow{{display:none}}@media (max-width:600px){{.wide{{display:none}}.narrow{{display:block}}.sheet:not(.nonames) .narrow.xn,.sheet.nonames .narrow.wn{{display:none}}main{{padding:16px 12px 32px}}.sheet{{padding:10px 6px}}.cta a,.cta button{{font-size:15px;padding:10px 12px;white-space:nowrap}}.cta a,.cta button{{flex:1}}.ktabs button{{padding:8px 10px;font-size:13.5px}}.lg{{display:none}}.kprint{{padding:7px 9px}}.kgame{{padding:7px 12px}}.krow{{gap:6px;flex-wrap:wrap}}.kact{{order:-1;flex:0 0 100%;justify-content:flex-end;padding-bottom:8px}}.kact .lg{{display:inline}}.cfg{{gap:2px 12px;justify-content:center}}.panel{{padding:2px 8px}}.prow{{gap:2px 10px}}.prow .keysel:not(.spd){{width:100%}}.seg button{{padding:3px 9px}}}}
.s8,.s6,.s5,.s3,.s1{{display:none}}.sheet.nonames .s8.nt .sys{{margin-bottom:-2.4%}}.sheet.nonames .s5.nt .sys{{margin-bottom:-3.5%}}.sheet.nonames .s6.nt .sys{{margin-bottom:-3.1%}}.sheet.nonames .s3.nt .sys{{margin-bottom:-5.1%}}.sheet.nonames .s1.nt .sys{{margin-bottom:-9.6%}}
@media screen{{.sheet.z .kv>div{{display:none!important}}.sheet.z[data-l=s8]:not(.tabs) .kv>.s8.nt,.sheet.z[data-l=s8].tabs .kv>.s8.tb,.sheet.z[data-l=s6]:not(.tabs) .kv>.s6.nt,.sheet.z[data-l=s6].tabs .kv>.s6.tb,.sheet.z[data-l=s5]:not(.tabs) .kv>.s5.nt,.sheet.z[data-l=s5].tabs .kv>.s5.tb,.sheet.z[data-l=wide]:not(.tabs) .kv>.wide.nt,.sheet.z[data-l=wide].tabs .kv>.wide.tb,.sheet.z[data-l=s3]:not(.tabs) .kv>.s3.nt,.sheet.z[data-l=s3].tabs .kv>.s3.tb,.sheet.z[data-l=narrow]:not(.tabs):not(.nonames) .kv>.narrow.nt:not(.xn),.sheet.z[data-l=narrow].nonames:not(.tabs) .kv>.narrow.nt:not(.wn),.sheet.z[data-l=narrow].tabs .kv>.narrow.tb,.sheet.z[data-l=s1]:not(.tabs) .kv>.s1.nt,.sheet.z[data-l=s1].tabs .kv>.s1.tb{{display:block!important;max-width:var(--zw,100%);margin-inline:auto}}}}
.vend{{display:inline-flex;align-items:center;gap:8px;margin-inline-start:auto}}.zm{{display:inline-flex;align-items:center;background:#1f23400d;border-radius:999px;padding:2px}}.zm button{{width:34px;height:34px;border:0;border-radius:50%;background:none;color:#1f2340;font:600 20px/1 Rubik,system-ui,sans-serif;cursor:pointer}}.zm button:hover:not(:disabled){{background:#fff;box-shadow:0 1px 3px #1f234029}}.zm button:disabled{{opacity:.35;cursor:default}}.zm button:focus-visible{{outline:2px solid #2fa6d8}}.zm button.zr{{width:auto;border-radius:999px;padding:0 8px;font:500 13px Rubik,system-ui,sans-serif;color:#1f2340b3}}.zm button.zr:disabled{{opacity:1;color:#1f2340b3}}.zm button.zr:not(:disabled){{color:#2fa6d8;font-weight:600}}.fsb{{height:38px}}.fsb[aria-pressed=true]{{background:#2fa6d8;color:#fff}}
body.fs{{overflow:hidden}}body.fs #stage{{position:fixed;inset:0;z-index:30;background:#fff;overflow-y:auto;padding:6px 10px 80px}}body.fs .sheet{{box-shadow:none;padding:6px 4px;border-radius:0}}body.fs .player{{box-shadow:none;background:#f4f7fb}}.fshint{{position:fixed;top:14px;left:50%;transform:translateX(-50%);z-index:40;white-space:nowrap;background:#1f2340e6;color:#fff;padding:9px 18px;border-radius:999px;font-size:15px;pointer-events:none;opacity:0;transition:opacity .3s}}.fshint.on{{opacity:1}}.fshint kbd{{font:600 13px Rubik,system-ui,sans-serif;background:#ffffff26;border-radius:6px;padding:1px 7px;margin:0 3px}}body.fs .tools{{margin:0 0 4px;gap:6px}}body.fs .player{{margin-inline-end:46px}}.fsx{{display:none}}body.fs .fsx{{display:flex;position:fixed;top:max(8px,env(safe-area-inset-top));left:max(8px,env(safe-area-inset-left));z-index:35;width:40px;height:40px;align-items:center;justify-content:center;border:0;border-radius:50%;background:#1f2340b3;color:#fff;cursor:pointer;box-shadow:0 2px 8px #1f234033}}body.fs .fsx:hover{{background:#1f2340}}.fsx svg{{width:20px;height:20px}}.fsx:focus-visible{{outline:2px solid #2fa6d8;outline-offset:2px}}body.fs .player{{margin-top:0}}
@media (max-width:600px){{.vend{{margin-inline-start:0;flex:0 0 100%;justify-content:center}}}}
@media (max-width:600px),(max-height:500px){{body.fs .tools{{gap:4px}}body.fs .player{{padding:4px 6px;gap:6px;border-radius:14px}}body.fs #listen{{font-size:15px;gap:8px}}body.fs #listen svg{{width:36px;height:36px;padding:10px}}body.fs .player .ib{{min-width:34px;height:34px}}body.fs .cfg>:not(.vend){{display:none}}body.fs .cfg{{margin-top:2px}}body.fs .zm button{{width:30px;height:30px}}body.fs .fsb{{height:34px}}.fshint{{top:auto;bottom:90px}}}}
@media (max-width:380px){{.ktabs button{{padding:8px 7px;font-size:13px}}.kgame{{padding:7px 10px}}}}
a.kprint{{text-decoration:none}}.pbrand{{display:none}}@media print{{.pbrand{{display:flex;align-items:center;gap:8px;font-size:13px;border-bottom:1px solid #1f234026;padding-bottom:6px;margin:0 0 6px}}.pbrand img{{height:28px;width:auto}}.pbrand .pu{{margin-inline-start:auto;direction:ltr}}.lyrics{{break-inside:avoid}}.wide{{display:block}}.narrow{{display:none}}.tools,.bar,footer,.noprint{{display:none}}body{{background:#fff}}main{{padding:0}}.sheet{{box-shadow:none;padding:0}}.sys{{break-inside:avoid}}}}
</style></head><body>
<a class="skip" href="#sheet">לדלג לתווים</a>
{nav('../../','../','../../../','')}
<main{' class="pno"' if PN else ' class="hasmk"' if HASMK else ''}>
<p class="pbrand"><img src="../../../logo-clef.png" alt="" width="30" height="32"><span><b>רה דיאז</b> – מדברים מוזיקה</span><span class="pu">rediez.co.il/{sid}</span></p>
<h1>{E(P['h1'])}</h1>
<p class="sub">{E(s['c'])} · <span id="keyName">{E(P.get('key',''))}</span> · משקל {E(s['m'])} <span class="lvl lv{['מתחילים','בינוני','מתקדם'].index(lv0)}" data-feature="levels">רמה: {lv0}</span></p>
<p class="noprint">{E(P['intro'])}</p>
<div id="stage">
<div class="tools noprint">
<div class="player"><button type="button" id="listen">{ICO_LISTEN}<span>האזנה</span></button><button type="button" class="rate" id="rate" data-feature="speed" dir="ltr" aria-label="מהירות ההאזנה" title="מהירות ההאזנה">1×</button><label class="ib" data-feature="metro" title="מטרונום"><input type="checkbox" id="metro" aria-label="מטרונום">{ICO_METRO}</label><button type="button" class="ib follow" id="followGame" data-feature="follow" title="לנגן על כלי – הסמן עוקב" aria-label="לנגן על כלי – הסמן עוקב">{ICO_MIC}<span>לנגן על כלי</span></button></div>
<div class="chip trsel" id="trBox" data-feature="follow" hidden role="group" aria-label="הכלי שלי"><span class="lbl">הכלי שלי</span><span class="seg tr"><button type="button" data-tr="0">בדו</button><button type="button" data-tr="2">בסי♭</button><button type="button" data-tr="9">במי♭</button><button type="button" data-tr="7">בפה</button></span><span class="heard" id="heard" aria-live="polite"></span></div>
<div class="cfg">{verrow}{verrow2}<label class="chip"><input type="checkbox" id="mono"{'' if NOCOL else ' checked'}><i></i>צבעים</label><label class="chip"><input type="checkbox" id="nonames"{'' if ADV else ' checked'}><i></i>שמות התווים</label><label class="chip" data-feature="tabs"><input type="checkbox" id="tabs"><i></i>טאבים לגיטרה</label><label class="chip pmk"><input type="checkbox" id="marks" checked><i></i>סימני ביצוע</label><span class="vend"><span class="zm" data-feature="zoom" role="group" aria-label="גודל התווים"><button type="button" id="zOut" aria-label="תווים קטנים יותר" title="תווים קטנים יותר">−</button><button type="button" class="zr" id="zReset" disabled>גודל</button><button type="button" id="zIn" aria-label="תווים גדולים יותר" title="תווים גדולים יותר">+</button></span><button type="button" class="ib fsb" id="fsBtn" data-feature="fullscreen" aria-pressed="false">{ICO_FS}<span>מסך מלא</span></button></span></div>
</div>
<div class="krow noprint">{keyrow}<div class="kact"><a class="kgame" id="playGame" href="../../?song={sid}">{ICO_PLAY}<span>לתרגל<span class="lg"> במשחק</span></span></a><button type="button" class="kprint" onclick="print()" title="הדפסה" aria-label="הדפסה">{ICO_PRINT}<span class="lg">הדפסה</span></button><a class="kprint" data-feature="pdf" href="../pdf/{sid}.pdf" download="{E(s['t'])} – תווים.pdf" title="הורדת קובץ PDF" aria-label="הורדת קובץ PDF">{ICO_DL}<span class="lg">PDF</span></a></div></div>
<div class="sheet{' kt' if multi else ''}{' mono nonames' if ADV else (' mono' if NOCOL else '')}" id="sheet" tabindex="-1" role="img" aria-label="התווים של {E(s['t'])}" aria-describedby="noteNames">{first}</div>
<div class="pbar noprint" id="pbar" hidden><button type="button" id="pp"></button><button type="button" id="ps">{ICO_STOP}<span>עצירה</span></button><small>רווח = הפסקה / המשך{'<br>לחיצה על תו = קפיצה אליו' if JUMP else ''}</small></div>
</div>
{lyrics(P)}
{video(P)}
<section class="noprint"><h2>אילו תווים יש בשיר?</h2><p class="notes" id="noteNames">{E(names)}</p>
<h2>על השיר</h2><p>{E(P['about'])}</p>{zmr(P)}</section>
</main>
{more}
<footer><div class="fi"><nav class="fl" aria-label="קישורים"><a href="../">תווים לשירים</a><a href="../../">משחק קריאת תווים</a><a href="../contact.html" data-feature="contact">צור קשר</a><a href="../blank.html" data-feature="blank">דפי תווים ריקים</a><a href="../kriat-tavim.html" data-feature="learnlink">מדריך קריאת תווים</a><a href="../halilit.html" data-feature="recorder">תווים לחלילית</a><a href="../access.html">הצהרת נגישות</a><a href="../terms.html" data-feature="legal">תקנון</a><a href="../privacy.html" data-feature="legal">פרטיות</a></nav><p class="fc">© רה דיאז – מדברים מוזיקה · כל הזכויות שמורות</p></div></footer>
<button type="button" class="fsx noprint" id="fsX" aria-label="יציאה ממסך מלא" title="יציאה ממסך מלא">{ICO_FSX}</button><div class="fshint" id="fsHint" role="status"></div>
<div class="game" id="game" hidden role="dialog" aria-modal="true" aria-label="תרגול במשחק – {E(s['t'])}"><button class="close" id="closeGame">✕ חזרה לתווים</button><iframe id="gameFrame" title="תו-לי – {E(s['t'])}" allow="autoplay; microphone"></iframe></div>
<script>const PAGE={pagedata};</script>
<script>
let SEQ=PAGE.sh?null:PAGE.seq||null;const EXP=a=>SEQ?SEQ.map(i=>a[i]):a;let NOTES=EXP(PAGE.notes),KEY='';   // NOTES = in the order they are played (repeats written out); mark() finds the note on the sheet through SEQ
const BPM=PAGE.bpm,KD=PAGE.kd,RM=matchMedia('(prefers-reduced-motion: reduce)').matches;   // RM: the person asked their device for less motion — the page jumps instead of gliding
const PRESSED=()=>document.querySelectorAll('.ktabs button,.vtabs button,[data-tr]').forEach(b=>b.setAttribute('aria-pressed',b.classList.contains('on')));   // screen readers hear which key / version / instrument is chosen
const LBI={json.dumps(ICO_LISTEN+'<span>האזנה</span>')},LBS={json.dumps(ICO_STOP+'<span>עצירה</span>')},PPI={json.dumps(ICO_PAUSE+'<span>הפסקה</span>')},PRI={json.dumps(ICO_LISTEN+'<span>המשך</span>')};let AC,BUF=null,srcs=[],tm=[],playing=false;const LB=document.getElementById('listen'),SH=document.getElementById('sheet'),MK=document.createElement('div');MK.className='mark';MK.hidden=true;SH.appendChild(MK);
const PSET=(()=>{{try{{const q=new URLSearchParams(location.search).get('piano');if(q==='sal'||q==='ms'){{sessionStorage.setItem('piano',q);return q}}return sessionStorage.getItem('piano')||'ms'}}catch(e){{return 'ms'}}}})();
const SNDR=()=>{{try{{return localStorage.getItem('rediez-snd')==='recorder'&&!PAGE.pn}}catch(e){{return false}}}};   // general settings (Mali 12.12): listen with a recorder — not piano pieces / two hands
async function piano(){{if(SNDR()&&!piano.rf){{try{{if(!RCD.ready())await RCD.init(AC,await (await fetch(PAGE.root+'sounds/recorder-ms.json')).json());return 'rec'}}catch(e){{piano.rf=1}}}}
  if(PAGE.p2&&!piano.fail){{try{{if(!PIANO.ready())await PIANO.init(AC,await (await fetch(PAGE.root+'sounds/piano-'+PSET+'.json')).json());return 'p2'}}catch(e){{piano.fail=1}}}}   // the new piano; if it can't load, the old one below
if(BUF)return BUF;const l=await (await fetch(PAGE.root+'sounds/piano.json')).json();
  BUF=await Promise.all(l.map(u=>new Promise(ok=>{{const b=atob(u.includes(',')?u.split(',')[1]:u),a=new Uint8Array(b.length);for(let j=0;j<b.length;j++)a[j]=b.charCodeAt(j);AC.decodeAudioData(a.buffer,ok,()=>ok(null))}})));return BUF}}
let ONSET=false;
function mark(i){{const V=[...SH.querySelectorAll('.kv:not([hidden])>div')].find(e=>e.offsetParent)||SH,Q=ONSET&&PAGE.oseq?PAGE.oseq:SEQ,h=V.querySelectorAll(ONSET?'rect.on':'.nh')[Q&&Q[i]!=null?Q[i]:i];if(!h){{MK.hidden=true;return}}const r=h.getBoundingClientRect(),sv=h.closest('svg').getBoundingClientRect(),o=SH.getBoundingClientRect();
  MK.hidden=false;MK.style.left=(r.left+r.width/2-o.left)+'px';MK.style.top=(sv.top-o.top+sv.height*(PAGE.pn?.25:.12))+'px';MK.style.height=(sv.height*(PAGE.pn?.62:.62))+'px';MK.style.width=(sv.width*.045)+'px';MK.style.marginLeft=(-sv.width*.0225)+'px';
  // keep the line being played near the top, so the next line is always in view
  const sy=h.closest('.sys'),all=[...V.querySelectorAll('.sys')],nx=all[all.indexOf(sy)+1],st=sy.getBoundingClientRect(),end=(nx||sy).getBoundingClientRect().bottom;
  const T=FS?12:70;if(st.top<T-10||end>innerHeight-8)(FS?STG:window).scrollBy({{top:st.top-T,behavior:RM?'auto':'smooth'}})}}   // full screen: the stage scrolls, not the page
let starts=[],endT=0,raf=0,paused=false;const PB=document.getElementById('pbar'),PP=document.getElementById('pp');
let CUE=0;   // where listening starts when nothing plays (jump)
function stop(){{CUE=0;MK.classList.remove('cue');ONSET=false;const hz=AC&&(PAGE.p2&&PIANO.ready()||RCD.ready());if(hz){{PIANO.hush(AC);RCD.hush(AC)}}srcs.forEach(x=>{{try{{x.stop(hz?AC.currentTime+.06:0)}}catch(e){{}}}});srcs=[];tm.forEach(clearTimeout);tm=[];cancelAnimationFrame(raf);playing=false;MK.hidden=true;LB.innerHTML=LBI;LB.classList.remove('on');PB.hidden=true;
  if(paused&&AC){{AC.resume()}}paused=false;PP.innerHTML=PPI}}
// the marker follows the sound itself (AudioContext time), so pausing the sound pauses the marker too
function tick(){{if(!playing)return;const t=AC.currentTime;let i=-1;while(i+1<starts.length&&starts[i+1]<=t)i++;if(i>=0&&i!==tick.i){{tick.i=i;mark(i)}}if(t>endT){{stop();return}}raf=requestAnimationFrame(tick)}}
function pause(){{if(!playing)return;paused=!paused;if(paused){{AC.suspend();PP.innerHTML=PRI}}else{{AC.resume();PP.innerHTML=PPI}}}}
async function listen(from){{from=typeof from==='number'?from:0;if(playing)return stop();if(listen.busy)return;listen.busy=1;if(EAR&&EAR.live)fstop();AC=AC||new(window.AudioContext||window.webkitAudioContext)();AC.resume();LB.querySelector('span').textContent='…';
  let B;try{{B=await piano()}}finally{{listen.busy=0}}playing=true;paused=false;CUE=0;MK.classList.remove('cue');LB.innerHTML=LBS;LB.classList.add('on');PB.hidden=false;PP.innerHTML=PPI;const beat=60/(BPM*SPD);let t=AC.currentTime+.15,at=0;starts=[];tick.i=-1;
  if(METRO&&(!PAGE.pn||H2)){{const[na,nb]=PAGE.meter.split('/').map(Number),barQ=PAGE.bar||na*4/nb,bq=barQ/(nb===8&&na%3===0&&na>3?na/3:na),pos=PAGE.pn?PAGE.oq[from]||0:NOTES.slice(0,from).reduce((a,n)=>a+n[1],0),end=PAGE.pn?PAGE.end:NOTES.reduce((a,n)=>a+n[1],0);   // two hands (Mali 11.12): the metronome too, on the piece's own beats
    const FX=[];if(!PAGE.pn){{let ps=0;NOTES.forEach((n,i)=>{{ps+=n[1];if(n[2]&&i>=from)FX.push([ps,Math.min(n[1]*.5,2)])}})}}const xb=q=>FX.reduce((a,[e,x])=>a+(e<=q+1e-6?x:0),0);   // fermatas: the clicks after one wait for it
    let q0=from?Math.ceil((pos-PAGE.pk)/bq-1e-6)*bq+PAGE.pk:PAGE.pk-barQ;   // from the start: one bar to count in (a pickup is played inside it)
    if(!from)t+=(pos-q0)*beat;
    for(let q=q0;q<end-1e-6;q+=bq){{const tt=t+(q-pos+xb(q))*beat,up=PAGE.bs?(q<PAGE.pk+1e-6?Math.abs(((q-PAGE.pk)%barQ+barQ)%barQ)<1e-6:PAGE.bs.concat(PAGE.pk).some(b=>Math.abs(b-q)<1e-6)):Math.abs(((q-PAGE.pk)%barQ+barQ)%barQ)<1e-6||Math.abs(((q-PAGE.pk)%barQ+barQ)%barQ-barQ)<1e-6;
      // a dry wooden click: a very short burst of noise through a narrow filter (a plain tone sounds like water drops)
      const o=AC.createBufferSource(),f=AC.createBiquadFilter(),g=AC.createGain();o.buffer=CLICK();f.type='bandpass';f.frequency.value=up?2600:1900;f.Q.value=4;
      o.connect(f);f.connect(g);g.connect(AC.destination);g.gain.setValueAtTime(up?1.6:1,tt);g.gain.exponentialRampToValueAtTime(.001,tt+.03);o.start(tt);o.stop(tt+.04);srcs.push(o)}}}}
  if(PAGE.pn){{ONSET=true;const off=from?PAGE.oq[from]||0:0;starts=PAGE.oq.map((q,i)=>i<from?-1:t+(q-off)*beat);   // the marker walks every beat that sounds, both hands (Mali 10.12: it waited for the right hand, bar 5)   // a piano piece: both hands (Mali 10.12)
    // schedule a few seconds ahead at a time (not all 450+ notes at once — phones choke on that and the sound breaks up)
    const EV=PAGE.pn.filter(e=>e[1]>=off-1e-6);let k=0;const pump=()=>{{if(!playing)return;const lim=AC.currentTime+3;
      while(k<EV.length){{let[m,q,len,v,v0]=EV[k];const at=t+(q-off)*beat;if(at>lim)break;k++;if(MKOFF)v=v0;   // performance marks off: every note at its plain loudness
        if(B==='p2'){{const s=PIANO.note(AC,AC.destination,m,at,len*beat,v);if(s)srcs.push(s);continue}}
        const b=B[m-60];if(b){{const s=AC.createBufferSource(),g=AC.createGain();s.buffer=b;s.connect(g);g.connect(AC.destination);g.gain.setValueAtTime(.85*v,at);g.gain.setTargetAtTime(0,at+Math.max(.3,len*beat*.9),.15);s.start(at);s.stop(at+len*beat+1);srcs.push(s)}}}}
      if(k<EV.length)tm.push(setTimeout(pump,400))}};pump();
    endT=t+(PAGE.end-off)*beat+.5;raf=requestAnimationFrame(tick);return}}
  let q=0;const bar=PAGE.bar||4,down=x=>PAGE.bs?PAGE.bs.concat(PAGE.pk).some(y=>Math.abs(y-x)<1e-6):Math.abs(((x-PAGE.pk)%bar+bar)%bar)<1e-6;
  const TRL=(m,u,t0,d,fn)=>{{const n=Math.max(4,2*Math.round(d/.25)),st=d/n;for(let k=0;k<n;k++)fn(k%2?m:u,t0+k*st,st)}};   // a trill: upper/main in turn over the whole note, even (an eighth at 120 = 4 × 62ms; Mali 11.12: a bit slower), ends on the main note   // a trill: upper and main note in turn, from the upper one, then the main note to the end (Mali 11.12)
  NOTES.forEach(([m,len,fe,tu,gm],i)=>{{const q0=q;q+=len;if(i<from){{starts.push(-1);return}}if(fe)len+=Math.min(len*.5,2);
    if(B==='p2'||B==='rec'){{starts.push(t+at);const vel=Math.min(1,.62+(down(q0)?.1:Math.abs(q0-Math.round(q0))<1e-6?.03:0)+(len>=2?.05:0)+(i===NOTES.length-1?.04:0));   // a little stress on the bar's first beat and on long notes, like a person playing
      const pn=(mm,a2,d2,vv)=>{{const s=B==='rec'?RCD.note(AC,AC.destination,mm+12,a2,d2*.97,vv):PIANO.note(AC,AC.destination,mm,a2,d2,vv);if(s)srcs.push(s)}},gd=gm?Math.min(.25,len/2)*beat:0;if(gm)pn(gm,t+at,gd,vel);   // a grace note: on the beat, a sixteenth taken from its note (Mali 11.12)
      if(tu&&!MKOFF)TRL(m,tu,t+at+gd,len*beat-gd,(mm,a2,d2)=>pn(mm,a2,d2,vel*.9));else pn(m,t+at+gd,len*beat-gd,gm?vel*.92:vel);at+=len*beat;return}}
    starts.push(t+at);const one=(mm,a2,d2)=>{{const b=B[mm-60];if(!b)return;const s=AC.createBufferSource(),g=AC.createGain();s.buffer=b;s.connect(g);g.connect(AC.destination);g.gain.setValueAtTime(.85,a2);g.gain.setTargetAtTime(0,a2+Math.max(d2<.25?.05:.3,d2*.9),d2<.25?.04:.15);s.start(a2);s.stop(a2+d2+1);srcs.push(s)}};const gd=gm?Math.min(.25,len/2)*beat:0;if(gm)one(gm,t+at,gd);if(tu&&!MKOFF)TRL(m,tu,t+at+gd,len*beat-gd,one);else one(m,t+at+gd,len*beat-gd);
    at+=len*beat}});endT=t+at+.5;raf=requestAnimationFrame(tick)}}
LB.addEventListener('click',()=>listen(CUE));
// piano pieces: 'סימני ביצוע' shows / hides dynamics, slurs and hairpins, and listening follows them or not (Mali 10.12); remembered for every piece
const MKB=document.getElementById('marks');let MKOFF=false;try{{MKOFF=localStorage.getItem('rediez-marks')==='0'}}catch(e){{}}
if(MKB&&(PAGE.pn||PAGE.mk)){{MKB.checked=!MKOFF;SH.classList.toggle('nomarks',MKOFF);MKB.addEventListener('change',()=>{{MKOFF=!MKB.checked;SH.classList.toggle('nomarks',MKOFF);try{{localStorage.setItem('rediez-marks',MKOFF?'0':'1')}}catch(e){{}}
  if(playing){{const i=Math.max(0,tick.i);stop();listen(i)}}}})}}
// listening speed: slow / normal / fast (saved for every song page); changing it while the tune plays goes on from the same note
let SPD=1;try{{SPD=+(localStorage.getItem('rediez-speed')||1)||1}}catch(e){{}}
const RT=document.getElementById('rate'),SPS=[1,1.3,.7];if(!SPS.includes(SPD))SPD=1;
const paintSp=()=>{{if(RT){{RT.textContent=String(SPD).replace(/^0/,'0')+'×';RT.setAttribute('aria-label',RT.textContent+' – מהירות ההאזנה')}}}};paintSp();   // one button, like a voice message: 1× → 1.3× → 0.7× → 1×
if(RT)RT.addEventListener('click',()=>{{SPD=SPS[(SPS.indexOf(SPD)+1)%SPS.length];try{{localStorage.setItem('rediez-speed',SPD)}}catch(e){{}}paintSp();
  if(playing){{const at=Math.max(0,tick.i),wasP=paused;stop();listen(at).then(()=>{{if(wasP)pause()}})}}}});
// metronome: one bar to count in, then a click on every beat; saved for every song page; switching it while the tune plays goes on from the same note
let CK=null;const CLICK=()=>{{if(!CK){{CK=AC.createBuffer(1,Math.round(AC.sampleRate*.04),AC.sampleRate);const d=CK.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=(Math.random()*2-1)*Math.exp(-i/(AC.sampleRate*.004))}}return CK}};
let METRO=false;try{{METRO=localStorage.getItem('rediez-metro')==='1'}}catch(e){{}}
const MT=document.getElementById('metro');if(MT){{MT.checked=METRO;MT.addEventListener('change',()=>{{METRO=MT.checked;try{{localStorage.setItem('rediez-metro',METRO?'1':'0')}}catch(e){{}}
  if(playing){{const at=Math.max(0,tick.i),wasP=paused;stop();listen(at).then(()=>{{if(wasP)pause()}})}}}})}}
PP.addEventListener('click',pause);document.getElementById('ps').addEventListener('click',stop);
document.addEventListener('rediez:set',e=>{{const{{k,v}}=e.detail;   // the general settings sheet (list.js): follow it right away
  if(k==='rediez-speed'){{SPD=SPS.includes(+v)?+v:1;paintSp()}}else if(k==='rediez-metro'){{METRO=v==='1';if(MT)MT.checked=METRO}}else if(k==='rediez-col'||k==='rediez-nm'){{VP();return}}else if(k!=='rediez-snd'||PAGE.pn)return;
  if(playing){{const at=Math.max(0,tick.i),wasP=paused;stop();listen(at).then(()=>{{if(wasP)pause()}})}}}});
// space bar: pause / go on while the tune plays; start it when nothing plays
addEventListener('keydown',e=>{{const ae=document.activeElement;if(e.code!=='Space'||e.repeat||ae&&/^(BUTTON|A|INPUT|TEXTAREA|SELECT|IFRAME|SUMMARY)$/.test(ae.tagName)||!G.hidden)return;e.preventDefault();   // not when a button, link or toggle has the focus: there Space presses it (keyboard users, WCAG 2.1.1)
  if(playing)pause();else if(!(EAR&&EAR.live))listen(CUE)}});
// ---- jump (Mali 10.12, PAGE.jp): tap a note → the marker moves there. Nothing playing: listening starts from it ·
// listening: it goes on from there · following with the mic: it waits for that note. ← / → = one note back / on.
function hits(){{const V=[...SH.querySelectorAll('.kv:not([hidden])>div')].find(e=>e.offsetParent)||SH;return[...V.querySelectorAll(PAGE.pn&&!(EAR&&EAR.live)?'rect.on':'.nh')]}}
function seqOf(v,near){{const Q=PAGE.pn&&!(EAR&&EAR.live)?PAGE.oseq:SEQ;if(!Q)return v;let b=-1;for(let i=0;i<Q.length;i++)if(Q[i]===v){{if(b<0)b=i;if(i>=near){{b=i;break}}}}return b}}   // with repeats a note sounds twice: take the next time it comes
function jumpTo(i){{const live=EAR&&EAR.live,n=live||!PAGE.pn?NOTES.length:PAGE.oq.length;if(i<0||i>=n)return;
  if(live){{FI=i;lastT=0;MISS=0;mark(i);return}}
  if(playing){{const wp=paused;stop();listen(i).then(()=>{{if(wp)pause()}});return}}
  CUE=i;ONSET=!!PAGE.pn;mark(i);MK.classList.add('cue')}}
if(PAGE.jp){{SH.classList.add('jp');
  SH.addEventListener('click',e=>{{const sv=e.target.closest&&e.target.closest('svg');if(!sv||!SH.contains(sv))return;const H=hits(),here=H.filter(h=>h.closest('svg')===sv);if(!here.length)return;
    let b=here[0],bd=1e9;here.forEach(h=>{{const r=h.getBoundingClientRect(),d=Math.abs(r.left+r.width/2-e.clientX);if(d<bd){{bd=d;b=h}}}});   // the note nearest to the tap, on that line
    const live=EAR&&EAR.live;jumpTo(seqOf(H.indexOf(b),playing?Math.max(0,tick.i):live?FI:CUE))}});
  addEventListener('keydown',e=>{{if(!G.hidden||!(e.key==='ArrowRight'||e.key==='ArrowLeft'))return;const ae=document.activeElement;if(ae&&/^(INPUT|TEXTAREA|SELECT|IFRAME)$/.test(ae.tagName))return;
    const live=EAR&&EAR.live;if(!playing&&!live&&MK.hidden)return;e.preventDefault();jumpTo((playing?Math.max(0,tick.i):live?FI:CUE)+(e.key==='ArrowRight'?1:-1))}})}}
for(const id of['mono','nonames'])document.getElementById(id).addEventListener('change',e=>document.getElementById('sheet').classList.toggle(id,!e.target.checked));
// general settings (Mali 12.12): colours / note names 'always' or 'never' instead of by the song's level. DEFV = what the level gives (the page, or the version chosen)
const DEFV={{mono:document.getElementById('mono').checked,nonames:document.getElementById('nonames').checked}};
function VP(){{if(PAGE.pn||H2)return;for(const[id,k]of[['mono','rediez-col'],['nonames','rediez-nm']]){{const c=document.getElementById(id);let p=null;try{{p=localStorage.getItem(k)}}catch(e){{}}const w=p==='1'?true:p==='0'?false:DEFV[id];if(c.checked!==w){{c.checked=w;c.dispatchEvent(new Event('change'))}}}}}}
// the page holds only the first key's music; the other keys and the guitar tab come from one more file, the first time they're needed
let FULL=null;function full(){{return FULL=FULL||fetch(PAGE.more).then(r=>{{if(!r.ok)throw r.status;return r.text()}}).then(h=>{{const cur=KEY||Object.keys(KD)[0]||'',t=document.createElement('template');t.innerHTML=h;
  SH.querySelectorAll('.kv').forEach(e=>e.remove());SH.prepend(t.content);SH.querySelectorAll('.kv').forEach(e=>e.hidden=e.dataset.k!==cur);mergeZ()}}).catch(e=>{{FULL=null;throw e}})}}
document.getElementById('tabs').addEventListener('change',async e=>{{if(e.target.checked)await full();SH.classList.toggle('tabs',e.target.checked);if(!MK.hidden&&EAR&&EAR.live)mark(FI)}});   // guitar tab under the music (fret numbers, first position)
const G=document.getElementById('game'),F=document.getElementById('gameFrame');
const openGame=()=>{{if(FS)setFS(false);if(EAR&&EAR.live)fstop();stop();F.src=PAGE.game+'?song='+PAGE.id+'&embed=1'+(KEY?'&key='+encodeURIComponent(KEY):'')+(SHORT==='s'?'&v=short':SHORT==='m'||PAGE.gmax?'&v=mid':'');G.hidden=false;document.body.style.overflow='hidden';BEHIND().forEach(e=>e.inert=true);document.getElementById('closeGame').focus()}};
const BEHIND=()=>document.querySelectorAll('body>*:not(#game):not(script)');   // while the game is open, the page behind it is out of reach (keyboard / screen reader)
const closeGame=()=>{{if(G.hidden)return;G.hidden=true;F.src='about:blank';document.body.style.overflow='';BEHIND().forEach(e=>e.inert=false);document.getElementById('playGame').focus()}};
addEventListener('keydown',e=>{{if(e.key==='Escape'&&!G.hidden)closeGame()}});
document.getElementById('playGame').addEventListener('click',e=>{{e.preventDefault();openGame()}});
// ---- play on an instrument: the page listens and the marker follows the player on this sheet ----
{EAR}
{PIANOJS}
const PCN=['דו','דו♯','רה','מי♭','מי','פה','פה♯','סול','סול♯','לה','סי♭','סי'],FB=document.getElementById('followGame'),FBI=FB.innerHTML,TB=document.getElementById('trBox'),HD=document.getElementById('heard');
let EAR=null,FI=0,TR=0;try{{TR=+(localStorage.getItem('rediez-tr')||0)}}catch(e){{}}
const fpc=i=>NOTES[i]?((NOTES[i][0]%12)+12)%12:-1;
function paintTr(){{TB.querySelectorAll('[data-tr]').forEach(b=>b.classList.toggle('on',+b.dataset.tr===TR));PRESSED()}}
TB.querySelectorAll('[data-tr]').forEach(b=>b.addEventListener('click',()=>{{TR=+b.dataset.tr;try{{localStorage.setItem('rediez-tr',TR)}}catch(e){{}}paintTr()}}));paintTr();
function fstop(){{if(EAR)EAR.stop();FB.classList.remove('on','done');FB.innerHTML=FBI;MK.hidden=true;MK.classList.remove('follow','miss');TB.hidden=true;HD.textContent=''}}
let lastT=0,beat=60/BPM,guard=0,REC=[],MISS=0;   // REC = the last notes heard, to find our place again   // when the last note was heard, the player's own tempo (seconds a beat), and a short "already counted" window
function fgo(n){{const t=AC.currentTime;
  if(lastT&&n===FI+1&&FI>0&&!NOTES[FI-1][2]){{const b=(t-lastT)/NOTES[FI-1][1];if(b>.12&&b<4)beat=beat*.6+b*.4}}   // learn the player's tempo from how long the last note took
  lastT=t;FI=n;
  if(FI>=NOTES.length){{fstop();HD.textContent='';FB.querySelector('span').textContent='כל הכבוד! 🎉 שוב';FB.classList.add('done');return}}
  mark(FI)}}
function fheard(p){{const t=AC.currentTime;
  if(t<guard&&p===fpc(FI-1))return;   // this note was already counted by its length (see flevel)
  REC=REC.concat(p).slice(-4);
  for(let k=0;k<3;k++)if(p===fpc(FI+k)){{MISS=0;fgo(FI+k+1);return}}   // the next note, or up to two notes further (notes we missed or the player skipped)
  // lost? the player went on playing (2 notes in a row that don't fit): look for the last 4 notes heard as a run in the song, the nearest one to where we are
  if(++MISS>=2)for(const n of[4]){{if(REC.length<n)continue;const r=REC.slice(-n);let best=-1,bs=0;
    for(let j=n-1;j<NOTES.length;j++){{let ok=true;for(let q=0;q<n;q++)if(fpc(j-n+1+q)!==r[q]){{ok=false;break}}
      const d=j+1-FI,s=d>=0?d:-2*d;if(ok&&(best<0||s<bs)){{best=j;bs=s}}}}   // the nearest run; going back counts double
    if(best>=0&&best+1!==FI){{MISS=0;lastT=0;fgo(best+1);return}}}}
  MK.classList.add('miss');setTimeout(()=>MK.classList.remove('miss'),350)}}   // another note: the marker waits
function flevel(p){{if(p>=0)HD.textContent='🎤 '+PCN[p];if(p<0||!lastT||FI<1)return;const t=AC.currentTime,L=NOTES[FI-1][1];
  // the same note again, played without a gap (legato): once it has lasted its length in the player's tempo, count the next one
  if(p===fpc(FI-1)&&p===fpc(FI)&&t-lastT>.9*L*beat){{guard=t+.35*L*beat+.2;fgo(FI+1)}}}}
FB.addEventListener('click',async()=>{{if(EAR&&EAR.live)return fstop();stop();
  AC=AC||new(window.AudioContext||window.webkitAudioContext)();AC.resume();
  EAR=EAR||makeEar({{ac:()=>AC,tr:()=>TR,target:()=>fpc(FI),note:fheard,level:flevel}});
  try{{await EAR.start()}}catch(e){{FB.querySelector('span').textContent=e&&e.name==='NotAllowedError'?'אין אישור למיקרופון':'המיקרופון לא נפתח';return}}
  FI=PAGE.pn?0:CUE;CUE=0;MK.classList.remove('cue');lastT=0;guard=0;REC=[];MISS=0;MK.classList.add('follow');mark(FI);FB.classList.remove('done');FB.classList.add('on');FB.innerHTML='{ICO_MIC}<span>מקשיבים · עצירה</span>';TB.hidden=false;HD.textContent='🎤 …'}});
// a sheet's id = its key, + '~s' for the short version (songs.js sh:8, switch versions); the page opens on the short one
let SHORT=PAGE.sh?'s':'';const vid=(k,sh)=>(k||PAGE.k0)+(sh?'~'+sh:'');   // SHORT = the version: 's' short, 'm' middle (songs.js sm, Mali 11.12), '' full
async function setKey(k){{if(!KD[k])return;if(H2)await setHands(false);await full();stop();if(EAR&&EAR.live){{FI=0;setTimeout(()=>mark(0),50)}}const[kb,vs]=(k+'~').split('~'),was=SHORT;SHORT=vs||'';if(PAGE.sh&&was!==SHORT){{const lv=PAGE.lv[SHORT||'f'],L=document.querySelector('.lvl');if(L){{L.textContent='רמה: '+lv;L.className='lvl lv'+['מתחילים','בינוני','מתקדם'].indexOf(lv)}}
  for(const id of['mono','nonames']){{const c=document.getElementById(id);c.checked=DEFV[id]=!!SHORT&&lv!=='מתקדם'&&!(id==='mono'&&PAGE.mm&&lv==='בינוני');c.dispatchEvent(new Event('change'))}}VP()}}   // full version, or any advanced one: no colours and no note names by default (Mali 9.12); the level shown follows the version
KEY=kb===PAGE.k0?'':kb;SEQ=SHORT?null:PAGE.seq||null;NOTES=EXP(KD[k].n);document.querySelectorAll('.kv').forEach(e=>e.hidden=e.dataset.k!==k);document.querySelectorAll('.ktabs button[data-k]').forEach(b=>b.classList.toggle('on',b.dataset.k===kb));document.querySelectorAll('.vtabs button[data-v]').forEach(b=>b.classList.toggle('on',b.dataset.v===SHORT));PRESSED();
  document.getElementById('keyName').textContent=KD[k].key;document.getElementById('noteNames').textContent=KD[k].names;const q=new URLSearchParams();if(KEY)q.set('key',KEY);if(PAGE.sh&&SHORT!=='s')q.set('v',SHORT==='m'?'mid':'full');history.replaceState(null,'',q.toString()?'?'+q:location.pathname)}}
document.querySelectorAll('[data-k]').forEach(b=>b.tagName==='BUTTON'&&b.addEventListener('click',()=>setKey(vid(b.dataset.k,SHORT))));
document.querySelectorAll('.vtabs button[data-v]').forEach(b=>b.addEventListener('click',()=>setKey(vid(KEY,b.dataset.v))));
// two hands (Mali 11.12, minuet): the same page also shows the piano version with both hands — the melody, its repeats and the mic follow stay the same
var H2=false;const H2B=document.querySelectorAll('.vtabs button[data-h]'),H2K=['pn','mt','oq','end','oseq','mseq'];
async function setHands(on){{if(!PAGE.h2||on===H2)return;await full();stop();if(EAR&&EAR.live)fstop();if(on&&KEY)await setKey(vid('',SHORT));H2=on;
  for(const id of['mono','nonames']){{const c=document.getElementById(id);if(on)c.dataset.was=c.checked?'1':'';c.checked=on?false:c.dataset.was==='1';c.dispatchEvent(new Event('change'))}}   // the piano sheet has no colours or names (Mali 11.12: with colours on it showed nothing) — back to her choice after
  if(on)Object.assign(PAGE,PAGE.h2);else H2K.forEach(k=>delete PAGE[k]);
  SEQ=on||!SHORT?PAGE.seq||null:null;NOTES=EXP(KD[vid(KEY,on?'':SHORT)].n);   // two hands = the full melody with its repeats
  {{const lv=PAGE.lv[on?'h':PAGE.sh&&SHORT?SHORT:'f'],L=document.querySelector('.lvl');if(L&&lv){{L.textContent='רמה: '+lv;L.className='lvl lv'+['מתחילים','בינוני','מתקדם'].indexOf(lv)}}}}
  if(PAGE.sh)document.querySelectorAll('.vtabs button[data-v]').forEach(b=>b.classList.toggle('on',!on&&b.dataset.v===SHORT));const M=document.querySelector('main');M.classList.toggle('pno',on);M.classList.toggle('h2',on);
  SH.querySelectorAll('.kv').forEach(e=>e.hidden=on?e.dataset.k!=='2h':e.dataset.k!==vid(KEY,SHORT));H2B.forEach(b=>b.classList.toggle('on',(b.dataset.h==='2')===on));PRESSED();
  const q=new URLSearchParams(location.search);if(on)q.set('v','2h');else q.delete('v');history.replaceState(null,'',q.toString()?'?'+q:location.pathname)}}
H2B.forEach(b=>b.addEventListener('click',()=>setHands(b.dataset.h==='2')));
if(PAGE.h2&&new URLSearchParams(location.search).get('v')==='2h')setHands(true);
// safety net (Mali 11.12): never an empty sheet. If the view asked for isn't on the page, the switches that are on are turned off one by one (names, tabs, colours) until notes show; no sheet for the version → the first one
{{const shown=()=>[...SH.querySelectorAll('.kv:not([hidden])')].some(v=>[...v.children].some(e=>e.offsetHeight>0));let tm=0;
  const fix=()=>{{if(shown())return;if(!SH.querySelector('.kv:not([hidden])')){{const v=SH.querySelector(`.kv[data-k="${{vid(KEY,SHORT)}}"]`)||SH.querySelector(`.kv[data-k^="${{KEY||PAGE.k0}}"]`)||SH.querySelector('.kv');if(v)v.hidden=false;if(shown())return}}for(const[id,on]of[['nonames',true],['tabs',true],['mono',true]]){{const c=document.getElementById(id);if(c&&c.checked===on&&!c.closest('[hidden]')){{c.checked=!on;c.dispatchEvent(new Event('change'));if(shown())return}}}}
}};
  new MutationObserver(()=>{{clearTimeout(tm);tm=setTimeout(fix,350)}}).observe(SH,{{subtree:true,childList:true,attributes:true,attributeFilter:['hidden','class']}})}}
PRESSED();
{{const u=new URLSearchParams(location.search),k=u.get('key'),uv=u.get('v'),f=PAGE.sh&&(uv==='full'||uv==='mid'&&PAGE.sm);if(k||f)setKey(vid(k,!PAGE.sh?'':uv==='full'?'':uv==='mid'&&PAGE.sm?'m':'s'))}}
VP();   // the visitor's colours / names choice (general settings)
document.getElementById('closeGame').addEventListener('click',closeGame);
// ---- bigger / smaller notes (switch zoom) and full screen (switch fullscreen) — Mali 9.12 ----
// one ladder from small to big: 8 / 6 / 5 / 4 / 3 / 2 / 1 bars a line (fewer bars = bigger notes). Computer opens on 4, phone on 2.
const ZL=[['s8',1],['s6',1],['s5',1],['wide',1],['s3',1],['narrow',1],['s1',1]],ZK=()=>FS?'rediez-zoom-fs':'rediez-zoom',ZD=()=>{{if(matchMedia('(max-width:600px)').matches)return 5;if(!FS)return 3;const w=innerWidth-24,want=Math.min(836,w)/520;let b=3,d=1e9;[[0,940],[1,720],[2,620],[3,520]].forEach(([i,W])=>{{const x=Math.abs(w/W-want);if(x<d){{d=x;b=i}}}});return b}};   // full screen on a computer: start with notes about as big as on the normal page — more bars a line (Mali 9.12)
let ZI=null,ZH=null,FS=false;const zsaved=()=>{{try{{const z=localStorage.getItem(ZK());if(z!==null&&ZL[+z])return +z}}catch(e){{}}return null}};ZI=zsaved();
function mergeZ(){{if(!ZH)return;const t=document.createElement('template');t.innerHTML=ZH;
  SH.querySelectorAll('.kv').forEach(kv=>{{if(kv.querySelector('.s8'))return;const z=[...t.content.querySelectorAll('.kz')].find(e=>e.dataset.k===kv.dataset.k);if(z)kv.append(...z.children)}})}}
let ZF=null;const zload=()=>ZF=ZF||fetch(PAGE.more.replace(/\\.html(\\?v=\\w+)?$/,'-z.html')+(PAGE.zv?'?v='+PAGE.zv:'')).then(r=>{{if(!r.ok)throw r.status;return r.text()}}).then(h=>{{ZH=h;mergeZ()}}).catch(e=>{{ZF=null;throw e}});
const ZO=document.getElementById('zOut'),ZN=document.getElementById('zIn'),ZR=document.getElementById('zReset');
async function zoom(i,keep){{i=Math.max(0,Math.min(ZL.length-1,i));
const[l,w]=ZL[i];if(/^s/.test(l))try{{await zload()}}catch(e){{return}}
  ZI=i;if(!keep)try{{localStorage.setItem(ZK(),i)}}catch(e){{}}
  const base=matchMedia('(max-width:600px)').matches?5:3,on=i!==base;SH.classList.toggle('z',on);if(on){{SH.dataset.l=l;SH.style.setProperty('--zw',w*100+'%')}}else{{delete SH.dataset.l;SH.style.removeProperty('--zw')}}
  ZO.disabled=i===0;ZN.disabled=i===ZL.length-1;const ch=i!==ZD();ZR.disabled=!ch;ZR.textContent=ch?'↺ רגיל':'גודל';ZR.setAttribute('aria-label',ch?'חזרה לגודל הרגיל':'גודל התווים');if(playing&&tick.i>=0)mark(tick.i);else if(!MK.hidden&&EAR&&EAR.live)mark(FI)}}   // at the smallest / biggest the button stays, just greyed (buttons don't disappear)
ZO.addEventListener('click',()=>zoom((ZI??ZD())-1));ZR.addEventListener('click',()=>{{zoom(ZD(),true);ZI=null;try{{localStorage.removeItem(ZK())}}catch(e){{}}}});ZN.addEventListener('click',()=>zoom((ZI??ZD())+1));
if(ZI!==null)zoom(ZI,true);else{{ZO.disabled=ZD()===0;ZN.disabled=false}}
// full screen: the player, the settings and the music fill the screen (the page's real full screen where the browser has it; on iPhone the window)
const STG=document.getElementById('stage'),FSB=document.getElementById('fsBtn'),FSI=FSB.innerHTML;
function setFS(on){{if(on===FS)return;FS=on;document.body.classList.toggle('fs',on);{{const z=zsaved();ZI=z;zoom(z??ZD(),true).then(()=>{{ZI=z}})}}FSB.setAttribute('aria-pressed',on);FSB.innerHTML=on?{json.dumps(ICO_FSX+"<span>יציאה ממסך מלא</span>")}:FSI;
  const d=document,el=d.documentElement;
  if(on){{if(el.requestFullscreen)el.requestFullscreen().catch(()=>{{}});else if(el.webkitRequestFullscreen)el.webkitRequestFullscreen()}}
  else if(d.fullscreenElement||d.webkitFullscreenElement){{(d.exitFullscreen||d.webkitExitFullscreen).call(d)}}
  if(on)hint();else HN.classList.remove('on');if(playing&&tick.i>=0)setTimeout(()=>mark(tick.i),80)}}
FSB.addEventListener('click',()=>setFS(!FS));document.getElementById('fsX').addEventListener('click',()=>setFS(false));
const HN=document.getElementById('fsHint');let hnT=0;   // how to get out: a short note when full screen opens (Esc on a computer, the same button on a phone)
function hint(){{HN.innerHTML=matchMedia('(hover:hover)').matches?'ליציאה ממסך מלא: <kbd>Esc</kbd>':'ליציאה ממסך מלא: הכפתור בפינה';HN.classList.add('on');clearTimeout(hnT);hnT=setTimeout(()=>HN.classList.remove('on'),3500)}}
for(const ev of['fullscreenchange','webkitfullscreenchange'])document.addEventListener(ev,()=>{{if(FS&&!(document.fullscreenElement||document.webkitFullscreenElement))setFS(false)}});   // the browser's own Esc / back
addEventListener('keydown',e=>{{if(e.key==='Escape'&&FS&&G.hidden)setFS(false)}});
</script>
</body></html>
'''
HOL_COL={'ראש השנה':'#e5483f','סוכות ושמחת תורה':'#3fae5a','חנוכה':'#2fa6d8','פורים':'#e35d9c','פסח':'#4caf8a','שבת ושמחות':'#7e57c2','מוזיקה קלאסית':'#b08d57','':'#f28c28'}
NOTE_COL=['#e5483f','#f28c28','#f2c21b','#3fae5a','#2fa6d8','#7e57c2','#e35d9c']   # דו…סי, the game's colours
def contour(notes,k=9):
    """a tiny picture of how the tune starts: the first k notes as coloured dots, higher note = higher dot"""
    ns=notes[:k];lo=min(n['d'] for n in ns);hi=max(n['d'] for n in ns);span=max(hi-lo,1)
    dots=''.join(f'<circle cx="{8+i*14}" cy="{30-(n["d"]-lo)*22/span:.1f}" r="5" fill="{NOTE_COL[n["d"]%7]}"/>' for i,n in enumerate(ns))
    lines=''.join(f'<line x1="0" x2="{16+(len(ns)-1)*14}" y1="{y}" y2="{y}"/>' for y in (8,19,30))
    return f'<svg class="tune" viewBox="0 0 {16+(len(ns)-1)*14} 38" aria-hidden="true"><g stroke="#1f234018">{lines}</g>{dots}</svg>'
LEVELS={'מתחילים':('beginners.html','#3fae5a'),'בינוני':('intermediate.html','#e0a800'),'מתקדם':('advanced.html','#e5483f')}   # page in beta/shirim, colour
HOLPAGES=set()
HOLS={'חנוכה':'hanukkah','פורים':'purim','פסח':'pesach','שבת ושמחות':'shabbat','ראש השנה':'rosh-hashana','סוכות ושמחת תורה':'sukkot','מוזיקה קלאסית':'classical'}   # holiday pages (Mali 9.12, beta): beta/shirim/hag-<slug>.html, for a holiday with 2+ songs
def hol_h1(h): return 'תווים למוזיקה קלאסית' if h.startswith('מוזיקה') else 'תווים לשירי '+h
def index(data,only=None,T=None,hol=None,rec=None):
    """the songs list. only = a level ('מתחילים') for the beginners page (Mali, 7.12): the same list, with only that level's songs"""
    T=T or dict(title='תווים לשירים להורדה – עם שמות התווים, להדפסה ולנגינה',desc='תווים לשירים לילדים, עם שם מתחת לכל תו: שירי חגים, שיר השמחה ועוד. להאזנה, להדפסה ולתרגול במשחק תו-לי.',
        canon=f'{SITE}shirim/',h1='תווים לשירים להורדה',p='שירים מוכרים בתווים פשוטים, עם שם מתחת לכל תו – להדפסה, לנגינה ולתרגול.')
    # the level buttons (Mali, 7.12): each leads to its own page; on a level page its button is marked and "כל השירים" leads back
    cnt={l:sum(1 for x in PAGES if level(data[x])[1]==l) for l in LEVELS}
    T['link']='<nav class="lvls" aria-label="לפי רמה"><span>לפי רמה:</span>'+''.join(
        f'<a href="{LEVELS[l][0]}"{" aria-current=page class=on" if l==only else ""} style="--c:{LEVELS[l][1]}"><i></i>{l}<em>{cnt[l]}</em></a>' for l in LEVELS if cnt[l])+(
        '<a href="./" class="all">כל השירים</a>' if only or hol else '')+'</nav>'
    if hol is not None:   # a holiday page: the other holiday pages instead of the level buttons (their counts are for all songs)
        T['link']='<nav class="lvls" aria-label="חגים נוספים"><span>עוד:</span>'+''.join(f'<a href="hag-{HOLS[h]}.html" style="--c:{HOL_COL.get(h,"#f28c28")}"><i></i>{"מוזיקה קלאסית" if h.startswith("מוזיקה") else "שירי "+h}</a>' for h in HOLS if h in HOLPAGES and h!=hol)+'<a href="./" class="all">כל השירים</a></nav>'
    if rec is not None:   # recorder page: filter by level inside the page (Mali 12.12 — no extra pages); level = of the recorder key
        RL={x:rec_level(next(v for v in data[x]['vars'] if not v.get('short') and not v.get('mid') and (v['k'] or '')==rec[x]),data[x]['t']) for x in rec}
        RLV={x:RL[x][1] for x in rec};RSC={x:RL[x][0] for x in rec}
        rc={l:sum(1 for x in rec if RLV[x]==l) for l in LEVELS}
        T['link']=('<nav class="lvls rlv" aria-label="לפי רמה"><span>לפי רמה:</span>'+''.join(f'<a href="?lv={l}" data-lvf="{l}" style="--c:{LEVELS[l][1]}"><i></i>{l}<em>{rc[l]}</em></a>' for l in LEVELS if rc[l])+
          '<a href="halilit.html" data-lvf="" class="all">כל השירים לחלילית</a></nav>'
          '<script>(function(){var n=document.currentScript.previousElementSibling;function f(l){n.querySelectorAll("[data-lvf]").forEach(function(a){var on=a.dataset.lvf===l&&l;a.classList.toggle("on",!!on);if(on)a.setAttribute("aria-current","true");else a.removeAttribute("aria-current")});'
          'document.querySelectorAll(".list .song").forEach(function(c){c.hidden=!!l&&c.dataset.lv!==l});document.querySelectorAll("main section[data-hol]").forEach(function(s){var k=s.querySelectorAll(".song:not([hidden])").length,e=s.querySelector("h2 em");s.hidden=!k;if(e)e.textContent=k});'
          'var c=document.querySelector(".count");if(c)c.textContent=document.querySelectorAll(".list .song:not([hidden])").length+" שירים"}'
          'n.addEventListener("click",function(e){var a=e.target.closest("[data-lvf]");if(!a)return;e.preventDefault();var l=a.dataset.lvf,cur=n.querySelector(".on");if(cur&&cur.dataset.lvf===l)l="";f(l);history.replaceState(null,"",l?"?lv="+encodeURIComponent(l):location.pathname)});'
          'document.addEventListener("DOMContentLoaded",function(){f(new URLSearchParams(location.search).get("lv")||"")})})()</script>')
    E=html.escape
    def card(sid,col):
        d=data[sid];c=d['c'].split(' · ')[0]
        if rec is not None:   # recorder page: open the song in the recorder key (?key=, the page marks that tab)
            k=rec[sid];k0=next(v['k'] or '' for v in d['vars'] if not v.get('short') and not v.get('mid'))
            kn=PAGES[sid].get('key','') if k==k0 else key_full(k,'מינור' in PAGES[sid].get('key',''))
            return (f'<a class="song" href="{sid}/{"?key="+k if k!=k0 else ""}" data-lv="{RLV[sid]}" style="--c:{col}">{contour(d["notes"])}<b>{E(d["t"])}</b>'
                    f'<span>{E(c)}{E(" · "+PAGES[sid]["holiday"]) if PAGES[sid].get("holiday") and not PAGES[sid]["holiday"].startswith("מוזיקה") else ""}</span><small>{E(kn)}</small></a>')
        return (f'<a class="song" href="{sid}/" data-lv="{level(d)[1]}" style="--c:{col}">{contour(d["notes"])}<b>{E(d["t"])}</b>'
                f'<span>{E(c)}<i class="lv" data-feature="levels"> · {level(d)[1]}</i></span><small>{E(PAGES[sid].get("key",""))}</small></a>')
    groups={}                                   # one section per holiday, in the order they appear in song_pages.json; songs with no holiday go last
    for sid in PAGES:
        if (not only or level(data[sid])[1]==only) and (hol is None or PAGES[sid].get('holiday','')==hol) and (rec is None or sid in rec): groups.setdefault(PAGES[sid].get('holiday',''),[]).append(sid)
    order=sorted(groups,key=lambda h:h=='')
    if rec is not None:   # recorder page (Mali 12.12): grouped by recorder level, not by holiday
        groups={l:sorted([x for g in groups.values() for x in g if RLV[x]==l],key=lambda x:RSC[x]) for l in LEVELS};groups={l:g for l,g in groups.items() if g};order=list(groups)
    COL=lambda h:LEVELS[h][1] if rec is not None else HOL_COL.get(h,"#f28c28")
    HD=lambda h:{'מתחילים':'שירים למתחילים','בינוני':'שירים ברמה בינונית','מתקדם':'שירים למתקדמים'}[h] if rec is not None else (h if h.startswith("מוזיקה") else "שירים ל"+h if h else "שירים נוספים")
    slug=lambda h:'h'+str(order.index(h))
    chips=''.join(f'<a href="#{slug(h)}" data-hol="{E(h)}" style="--c:{HOL_COL.get(h,"#f28c28")}">{E(h or "נוספים")}</a>' for h in order)
    hl=lambda h:f'<a class="hall" href="hag-{HOLS[h]}.html" data-feature="holpages">ל{"כל היצירות" if h.startswith("מוזיקה") else "כל שירי "+h} ←</a>' if hol is None and rec is None and h in HOLPAGES else ''
    if hol is not None or rec is not None:chips=''
    cards=''.join(f'<section id="{slug(h)}" data-hol="{E(h)}"><h2 style="--c:{COL(h)}">{E(HD(h))}<em>{len(groups[h])}</em>{hl(h)}</h2>'
                  f'<div class="list">{"".join(card(x,COL(h)) for x in groups[h])}</div></section>' for h in order)
    n=sum(len(v) for v in groups.values())
    return f'''<!doctype html>
<html lang="he" dir="rtl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="robots" content="noindex">
<title>{T["title"]}</title>
<meta name="description" content="{T["desc"]}">
<link rel="canonical" href="{T["canon"]}">
<link rel="icon" type="image/png" sizes="32x32" href="../../favicon-clef-32.png"><link rel="apple-touch-icon" href="../../apple-touch-icon-clef.png">
<link rel="preconnect" href="https://fonts.googleapis.com"><link href="https://fonts.googleapis.com/css2?family=Rubik:wght@400;500;700;800&display=swap" rel="stylesheet">
<style>
*{{box-sizing:border-box}}body{{margin:0;font-family:Rubik,system-ui,sans-serif;color:#1f2340;background:#f4f7fb;line-height:1.6}}
{NAV_CSS}
.hero{{background:none}}
.hin{{position:relative;max-width:900px;margin:0 auto;padding:34px 18px 40px;display:flex;align-items:center;gap:26px}}
.hin img{{width:clamp(120px,22vw,190px);height:auto;flex:none;filter:drop-shadow(0 10px 18px #1f234022)}}
h1{{font:800 clamp(28px,5.2vw,44px)/1.1 Rubik,system-ui,sans-serif;margin:0 0 10px;text-wrap:balance}}
.hin p{{margin:0 0 18px;font-size:17px}}
.go{{display:inline-flex;align-items:center;gap:8px;background:#e8453c;color:#fff;font-weight:700;font-size:17px;padding:11px 24px;border-radius:999px;text-decoration:none;box-shadow:0 5px 0 #b8322b,0 10px 22px #e8453c40}}
.go:active{{transform:translateY(3px);box-shadow:0 2px 0 #b8322b}}.go svg{{width:18px;height:18px}}
.count{{display:inline-block;font-size:15px;opacity:.7}}
main{{max-width:900px;margin:0 auto;padding:4px 18px 40px}}
.ext{{margin:44px 0 10px;padding-top:22px;border-top:1px solid #1f234014}}.ext h2{{margin:0 0 4px}}.ext .sub{{margin:0 0 12px;color:#1f2340c4;font-size:15px}}
.ext ul{{list-style:none;margin:0;padding:0;display:grid;grid-template-columns:repeat(auto-fill,minmax(250px,1fr));gap:10px}}
.ext li{{display:flex}}.ext a{{display:flex;flex-direction:column;flex:1;background:#fff;border-radius:14px;padding:11px 15px;box-shadow:0 1px 6px #1f234012;color:#1f2340;text-decoration:none;transition:box-shadow .2s}}.ext a:hover{{box-shadow:0 4px 14px #1f234022}}
.ext b{{display:block;font-size:16px}}.ext span{{display:block;font-size:14px;opacity:.7;margin-top:2px}}.ext small{{direction:ltr;display:block;text-align:end;font-size:12px;opacity:.72;margin-top:auto;padding-top:4px}}
.lvls{{display:flex;flex-wrap:wrap;align-items:center;gap:8px;margin:22px 0 4px}}.lvls span{{font-size:15px;opacity:.7;margin-inline-end:2px}}
.lvls a{{display:inline-flex;align-items:center;gap:8px;padding:8px 16px;border-radius:14px;background:#fff;color:#1f2340;text-decoration:none;font-weight:600;font-size:15px;box-shadow:0 1px 6px #1f234014;border:1.5px solid transparent;transition:box-shadow .2s,border-color .2s}}
.lvls a:hover{{box-shadow:0 3px 12px #1f234022}}.lvls a i{{width:9px;height:9px;border-radius:50%;background:var(--c)}}.lvls a em{{font-style:normal;font-weight:500;font-size:13px;opacity:.72}}
.lvls a.on{{border-color:var(--c)}}@media (max-width:600px){{.lvls{{gap:6px}}.lvls span{{display:none}}.lvls a{{padding:7px 11px;font-size:14px;gap:6px}}.lvls a em{{font-size:12px}}}}.lvls a.all{{background:none;box-shadow:none;font-weight:500;text-decoration:underline;text-underline-offset:3px;text-decoration-color:#1f234040;padding:8px 6px}}
.mine[hidden]{{display:none}}.mine h2{{margin-top:22px}}.mine .ml{{display:flex;flex-wrap:wrap;gap:8px}}
.mine .ms{{display:inline-flex;align-items:center;gap:8px;padding:7px 15px;border-radius:999px;background:#fff;color:#1f2340;text-decoration:none;font-size:15px;box-shadow:0 1px 6px #1f234014}}
.mine .ms:before{{content:"";width:7px;height:7px;border-radius:50%;background:var(--c)}}.mine .ms:hover{{box-shadow:0 3px 12px #1f234022}}.mine .ms b{{font-weight:500}}
.chips{{display:flex;flex-wrap:wrap;gap:8px;margin:18px 0 6px}}.chips a{{padding:6px 14px;border-radius:999px;background:#fff;color:#1f2340;text-decoration:none;font-weight:500;font-size:15px;box-shadow:inset 0 0 0 2px var(--c)}}
.chips a:hover{{background:var(--c);color:#fff}}
section{{scroll-margin-top:80px}}h2{{display:flex;align-items:center;gap:10px;font-size:22px;margin:30px 0 10px}}
h2:before{{content:"";width:12px;height:12px;border-radius:50%;background:var(--c)}}h2 .hall{{margin-inline-start:auto;font-size:14px;font-weight:500;color:#1f2340;text-decoration:none;opacity:.8}}h2 .hall:hover{{opacity:1;text-decoration:underline}}h2 em{{font-style:normal;font-size:13px;font-weight:500;opacity:.72}}
.list{{display:grid;grid-template-columns:repeat(auto-fill,minmax(250px,1fr));gap:14px}}
.song{{position:relative;background:#fff;border-radius:18px;padding:14px 18px 14px;box-shadow:0 2px 14px #1f234012;color:inherit;text-decoration:none;display:flex;flex-direction:column;border-top:5px solid var(--c);transition:transform .25s cubic-bezier(.45,0,.2,1),box-shadow .25s}}
.song:hover{{transform:translateY(-3px);box-shadow:0 10px 26px #1f23401f}}
.tune{{height:34px;width:auto;align-self:flex-start;margin:2px 0 6px}}.tune line{{stroke-width:1}}
.song i.lv{{font-style:normal}}.song b{{font-size:21px;line-height:1.25}}.song span{{opacity:.72}}.song small{{position:absolute;top:14px;inset-inline-end:16px;font-size:12px;padding:2px 9px;border-radius:999px;background:#1f23400b}}
footer{{margin-top:44px;border-top:1px solid #1f234014;background:#fff}}.fi{{max-width:900px;margin:0 auto;padding:22px 18px 28px;display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:12px 28px}}.fl{{display:flex;flex-wrap:wrap;gap:6px 22px}}.fl a{{color:#1f2340;text-decoration:none;font-weight:500;font-size:15px;transition:color .2s}}.fl a:hover{{color:#2fa6d8}}.fc{{margin:0;font-size:13px;opacity:.75}}
@media (max-width:600px){{.hin{{padding:22px 16px 34px;gap:14px}}.hin img{{width:96px}}.hin p{{font-size:15px}}.list{{grid-template-columns:1fr 1fr;gap:10px}}.song{{padding:10px 12px}}.song b{{font-size:17px}}.song span{{font-size:13px}}.song small{{position:static;align-self:flex-start;margin-top:4px}}}}
</style></head><body>
{nav('../','./','../../','songs')}
<section class="hero" aria-labelledby="pageTitle"><div class="hin">
<div><h1 id="pageTitle">{T["h1"]}</h1>
<p>{T["p"]}</p>
<span class="count">{n} שירים · לכל שיר אפשר להאזין, להדפיס ולתרגל במשחק</span></div></div></section>
<main>{T["link"]}<section id="mine" class="mine" data-feature="related" data-href="ID/" hidden><h2 style="--c:#1f2340">השירים שלי</h2><div class="ml"></div></section>
<nav class="chips" aria-label="חגים">{chips}</nav>
{cards}
<b id="seasonOn" data-feature="season" style="display:contents"></b>
<script>/* the coming holiday first (Mali, 8.12): today's Hebrew date from the browser's own Hebrew calendar. Each holiday stays first until
3 days after it ends (people are still in the holiday mood), then the next holiday that has songs takes its place; the holidays keep their
round-the-year order after it (Hanukkah, Purim, Rosh Hashana, Sukkot…), the other groups stay last. The HTML keeps the calendar order (that's what Google reads).
?date=2027-03-20 shows the page as on that day (for checking). */
(function(){{var on=document.getElementById('seasonOn');if(!on||getComputedStyle(on).display=='none')return;
var M={{Tishri:1,Heshvan:2,Kislev:3,Tevet:4,Shevat:5,'Adar I':6,Adar:7,'Adar II':7,Nisan:8,Iyar:9,Sivan:10,Tamuz:11,Av:12,Elul:13}};
var END={{'ראש השנה':[1,10],'סוכות ושמחת תורה':[1,23],'חנוכה':[3,30],'ט"ו בשבט':[5,15],'טו בשבט':[5,15],'פורים':[7,15],'פסח':[8,22],'יום העצמאות':[9,5],'ל"ג בעומר':[9,18],'שבועות':[10,7]}};
try{{var F=new Intl.DateTimeFormat('en-u-ca-hebrew',{{day:'numeric',month:'long'}}),hd=function(x){{var r=[0,0];F.formatToParts(x).forEach(function(p){{if(p.type=='month')r[0]=M[p.value];if(p.type=='day')r[1]=+p.value}});return r}};
var q=/[?&]date=(\d{{4}}-\d\d-\d\d)/.exec(location.search),n=q?new Date(q[1]+'T12:00'):new Date();
n=new Date(n-3*864e5);   /* 3 days of grace after a holiday ends */
var h=hd(n),w=hd(new Date(n-7*864e5));if(!h[0]||!h[1])return;
var t=h[0]==4&&w[0]==3&&w[1]<=25?3*40+30:h[0]*40+h[1];   /* Hanukkah runs into Tevet: 8 days from 25 Kislev */
var key=function(el){{var e=END[el.getAttribute('data-hol')];if(!e)return null;var v=e[0]*40+e[1];return v>=t?v-t:v-t+600}};
var order=function(els){{var hol=[],rest=null;els.forEach(function(el){{var k=key(el);if(k===null){{if(!rest)rest=el}}else hol.push([k,el])}});
  if(!hol.length)return;hol.sort(function(a,b){{return a[0]-b[0]}});var par=hol[0][1].parentNode,at=rest||hol[hol.length-1][1].nextSibling;
  hol.forEach(function(x){{par.insertBefore(x[1],at)}})}};
order([].slice.call(document.querySelectorAll('section[data-hol]')));order([].slice.call(document.querySelectorAll('.chips a[data-hol]')))}}catch(e){{}}}})();
</script>
<section class="ext" aria-labelledby="extH"><h2 id="extH" style="--c:#1f2340">מאגרי תווים נוספים</h2>
<p class="sub">אתרים טובים שכדאי להכיר</p>
<ul>{EXT}</ul></section></main>
<footer><div class="fi"><nav class="fl" aria-label="קישורים"><a href="./">תווים לשירים</a><a href="../">משחק קריאת תווים</a><a href="contact.html" data-feature="contact">צור קשר</a><a href="blank.html" data-feature="blank">דפי תווים ריקים</a><a href="kriat-tavim.html" data-feature="learnlink">מדריך קריאת תווים</a><a href="halilit.html" data-feature="recorder">תווים לחלילית</a><a href="access.html">הצהרת נגישות</a><a href="terms.html" data-feature="legal">תקנון</a><a href="privacy.html" data-feature="legal">פרטיות</a></nav><p class="fc">© רה דיאז – מדברים מוזיקה · כל הזכויות שמורות</p></div></footer>
<script src="list.js?v={LIST_V}" defer></script>
</body></html>
'''
def order():   # the songs in the list page's order: by holiday (calendar order of song_pages.json), no holiday last
    g={}
    for sid in PAGES: g.setdefault(PAGES[sid].get('holiday',''),[]).append(sid)
    return [x for h in sorted(g,key=lambda h:h=='') for x in g[h]]
def more_songs(sid,data):
    """other songs, in the empty side space (wide screens) or at the end of the page: the next song, more for the same holiday, then a few others.
    The 'others' are picked at random but stay the same on every build (seeded by the song id), so Google sees steady links."""
    import random
    O=order();i=O.index(sid);nxt=O[(i+1)%len(O)];h=PAGES[sid].get('holiday','');E=html.escape
    same=[x for x in O if x not in (sid,nxt) and h and PAGES[x].get('holiday')==h][:3]
    rest=[x for x in O if x not in (sid,nxt) and x not in same];random.Random(sid).shuffle(rest)
    rest=sorted(rest,key=lambda x:bool(h) and PAGES[x].get('holiday')==h)[:max(2,4-len(same))]   # other holidays first, for variety
    def a(x,cls=''):
        hx=PAGES[x].get('holiday','');col=HOL_COL.get(hx,'#f28c28');sub=('שיר ל'+hx) if hx else data[x]['c'].split(' · ')[0]
        return f'<a class="ms{cls}" href="../{x}/" style="--c:{col}"><b>{E(data[x]["t"])}</b><span>{E(sub)}</span></a>'
    # the links written here are what Google sees (and what shows without JavaScript); list.js redoes the choice for each visitor
    out=f'<aside class="more noprint" data-feature="related" aria-label="שירים נוספים" data-me="{sid}" data-href="../ID/"><div><h2>השיר הבא</h2><div class="ml">'+a(nxt,' next')+'</div>'
    if same:out+=f'<h3>שירים נוספים ל{E(h)}</h3><div class="ml">'+''.join(a(x) for x in same)+'</div>'
    out+='<h3>'+'שירים נוספים'+'</h3><div class="ml">'+''.join(a(x) for x in rest)+'</div></div></aside>'
    return out+f'<script src="../list.js?v={LIST_V}" defer></script>'

LIST_JS=r'''// shared by the song pages and the songs list: the list of songs, the side list ("השיר הבא / שירים נוספים") chosen for this visitor,
// and "השירים שלי" - the songs this visitor played, kept on this device only (localStorage). Built by dev/song_pages.py - don't edit by hand.
// ---- general settings (⚙ in the top bar, Mali 12.12): one sheet for the whole site + the game's sound, kept on this device (localStorage).
// Each choice is written at once and announced with a 'rediez:set' event, so an open song page follows it (song.js).
(()=>{
const G=document.getElementById('gear');if(!G)return;
const rd=k=>{try{return localStorage.getItem(k)}catch(e){return null}},wr=(k,v)=>{try{if(v==='')localStorage.removeItem(k);else localStorage.setItem(k,v);const t=JSON.parse(localStorage.getItem('rediez-set-t')||'{}');t[k]=Date.now();localStorage.setItem('rediez-set-t',JSON.stringify(t))}catch(e){}};   // when each choice was made: the newest wins between devices ('החשבון שלי')
const LV=[['','לפי רמת השיר'],['1','תמיד'],['0','בלי']];
const ROWS=[   // [key, title, hint, choices, default]
 ['הצליל',[['rediez-snd','הצליל בהאזנה','בעמודי השירים ובמשחק. יצירות לפסנתר תמיד בפסנתר.',[['piano','פסנתר'],['recorder','חלילית']],'piano']]],
 ['עמודי השירים',[['rediez-col','צבעים בתווים','',LV,''],['rediez-nm','שמות התווים','',LV,''],
   ['rediez-speed','מהירות ההאזנה','',[['0.7','איטי'],['1','רגיל'],['1.3','מהיר']],'1'],['rediez-metro','מטרונום','',[['0','כבוי'],['1','פועל']],'0']]]];
const E=t=>t.replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const st=document.createElement('style');st.textContent=`
.setV{position:fixed;inset:0;z-index:50;background:#1f234055;overflow:auto;overscroll-behavior:contain;animation:setF .25s ease both}
.setV[hidden]{display:none}
.setC{position:relative;box-sizing:border-box;background:#fff;color:#1f2340;width:min(460px,calc(100% - 24px));margin:76px auto 24px 12px;border-radius:24px;padding:22px 22px 18px;box-shadow:0 18px 50px #0003;text-align:right;animation:setU .32s cubic-bezier(.2,.8,.25,1) both}
.setC h2{margin:0 0 2px;font-size:22px}.setC .sub{margin:0 0 6px;font-size:14px;opacity:.72}
.setC h3{margin:18px 0 2px;font-size:13px;font-weight:700;letter-spacing:.02em;opacity:.62}
.setX{position:absolute;top:14px;inset-inline-end:14px;width:38px;height:38px;border-radius:12px;border:0;background:#f4f5fa;color:inherit;font-size:16px;cursor:pointer}
.setR{padding:12px 0;border-bottom:1px solid #1f234014}.setR:last-child{border-bottom:0}
.setR>b{display:block;font-size:16px}.setR>small{display:block;font-size:13px;opacity:.72;margin-top:2px}
.setS{display:flex;flex-wrap:wrap;gap:6px;margin-top:8px}
.setS button{font:inherit;font-size:15px;font-weight:600;padding:7px 14px;border-radius:999px;border:1.5px solid #1f234024;background:#fff;color:#1f2340;cursor:pointer}
.setS button:hover{border-color:#1f234055}.setS button[aria-pressed=true]{background:#ffc928;border-color:#ffc928}
.setX:focus-visible,.setS button:focus-visible{outline:2px solid #2fa6d8;outline-offset:2px}
.setC .foot{margin:12px 0 0;font-size:13px;opacity:.68}
@keyframes setF{from{opacity:0}}@keyframes setU{from{opacity:0;transform:translateY(14px)}}
@media (max-width:520px){.setC{width:100%;min-height:100%;margin:0;border-radius:0;padding:max(18px,env(safe-area-inset-top)) 16px calc(18px + env(safe-area-inset-bottom))}.setX{top:max(14px,env(safe-area-inset-top))}}
@media (prefers-reduced-motion:reduce){.setV,.setC{animation:none}}`;document.head.appendChild(st);
const V=document.createElement('div');V.className='setV';V.hidden=true;
V.innerHTML='<div class="setC" role="dialog" aria-modal="true" aria-labelledby="setT"><button type="button" class="setX" aria-label="סגירה">✕</button><h2 id="setT">הגדרות</h2><p class="sub">לכל האתר ולמשחק</p>'+
  ROWS.map(([h,rs])=>'<h3>'+E(h)+'</h3>'+rs.map(([k,t,hint,ch])=>`<div class="setR"><b id="l-${k}">${E(t)}</b>${hint?'<small>'+E(hint)+'</small>':''}<div class="setS" role="group" aria-labelledby="l-${k}">`+
    ch.map(([v,n])=>`<button type="button" data-k="${k}" data-v="${v}" aria-pressed="false">${E(n)}</button>`).join('')+'</div></div>').join('')).join('')+
  (typeof ACCT!=='undefined'?'<h3>החשבון שלי</h3><div class="setR" id="acctBox"></div>':'')+'<p class="foot">נשמר במכשיר הזה'+(typeof ACCT!=='undefined'?', ובחשבון אם נכנסים עם מייל':'')+'.</p></div>';
document.body.appendChild(V);
const C=V.firstElementChild,DEF=Object.fromEntries(ROWS.flatMap(r=>r[1]).map(r=>[r[0],r[4]]));
const cur=k=>{const v=rd(k);return v===null||!V.querySelector(`[data-k="${k}"][data-v="${v}"]`)?DEF[k]:v};
const paint=()=>V.querySelectorAll('[data-k]').forEach(b=>b.setAttribute('aria-pressed',cur(b.dataset.k)===b.dataset.v));
V.addEventListener('click',e=>{const b=e.target.closest('[data-k]');if(!b)return;const k=b.dataset.k,v=b.dataset.v;wr(k,v);paint();
  document.dispatchEvent(new CustomEvent('rediez:set',{detail:{k,v}}))});
let back=null;
const open=()=>{back=document.activeElement;paint();if(typeof ACCT!=='undefined')ACCT.mount(document.getElementById('acctBox'));V.hidden=false;V.scrollTop=0;G.setAttribute('aria-expanded','true');document.documentElement.style.overflow='hidden';C.querySelector('.setX').focus()};
const close=()=>{if(V.hidden)return;V.hidden=true;G.setAttribute('aria-expanded','false');document.documentElement.style.overflow='';if(back&&back.focus)back.focus()};
G.addEventListener('click',()=>V.hidden?open():close());C.querySelector('.setX').addEventListener('click',close);
V.addEventListener('pointerdown',e=>{if(e.target===V)close()});
addEventListener('keydown',e=>{if(V.hidden)return;if(e.key==='Escape'){e.preventDefault();close();return}
  if(e.key==='Tab'){const f=[...C.querySelectorAll('button')],a=f[0],z=f[f.length-1];if(e.shiftKey&&document.activeElement===a){e.preventDefault();z.focus()}else if(!e.shiftKey&&document.activeElement===z){e.preventDefault();a.focus()}}});
})();
(()=>{
const SONGS=__SONGS__;   // [id, title, holiday, colour, difficulty], in the list page's order
const BY=Object.fromEntries(SONGS.map(s=>[s[0],s]));
const get=(k,d)=>{try{return JSON.parse(localStorage.getItem(k))||d}catch(e){return d}},put=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}};
const E=t=>t.replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const link=(el,s,c='')=>`<a class="ms${c}" href="${el.dataset.href.replace('ID',s[0])}" style="--c:${s[3]}"><b>${E(s[1])}</b></a>`;
// ---- "my songs": a song counts once the visitor listened to it, played along with the mic, or stayed on its page 45 seconds (only while it was on screen)
const MIN_SEC=45;
const mine=()=>{const m=get('rediez-mine',{});return Object.keys(m).filter(id=>BY[id]&&(m[id].t>=MIN_SEC||m[id].l||m[id].p)).sort((a,b)=>m[b].at-m[a].at)};
function track(me){
  const rec=f=>{const m=get('rediez-mine',{}),r=m[me]=m[me]||{t:0};f(r);r.at=Date.now();put('rediez-mine',m)};
  let t0=document.hidden?0:Date.now();
  const flush=()=>{if(t0){const d=(Date.now()-t0)/1000;if(d>0&&d<120)rec(r=>r.t=Math.round((r.t||0)+d))}t0=document.hidden?0:Date.now()};   // a long gap = the computer slept: not counted
  setInterval(flush,10000);document.addEventListener('visibilitychange',flush);addEventListener('pagehide',flush);
  for(const[id,k]of[['listen','l'],['followGame','p']]){const b=document.getElementById(id);if(b)b.addEventListener('click',()=>rec(r=>r[k]=1))}
}
// ---- the songs list page: "השירים שלי" on top, the last played first
const M=document.getElementById('mine');
if(M){const ids=mine();if(ids.length){M.querySelector('.ml').innerHTML=ids.map(id=>link(M,BY[id])).join('');M.hidden=false}}
// ---- a song page: the side list
const box=document.querySelector('.more[data-me]');if(!box)return;
const me=box.dataset.me,I=SONGS.findIndex(s=>s[0]===me);if(I<0)return;
track(me);
let seen=get('rediez-seen',{});seen[me]=Date.now();put('rediez-seen',seen);   // pages this visitor opened
const S=SONGS[I],H=S[2],fresh=s=>!seen[s[0]],shuffle=a=>{for(let i=a.length-1;i>0;i--){const j=Math.random()*(i+1)|0;[a[i],a[j]]=[a[j],a[i]]}return a};
// the next song: the next one in the list that this visitor hasn't opened yet (or simply the next one)
const after=[...SONGS.slice(I+1),...SONGS.slice(0,I)],next=after.find(fresh)||after[0];
const others=SONGS.filter(s=>s!==S&&s!==next);
// the same holiday: new ones first, in a different order each visit
const same=H?[...shuffle(others.filter(s=>s[2]===H&&fresh(s))),...shuffle(others.filter(s=>s[2]===H&&!fresh(s)))].slice(0,3):[];
// more songs: other holidays, new ones first, then the nearest in difficulty to this song
const near=s=>Math.round(Math.abs(s[4]-S[4])/2);
const rest=shuffle(others.filter(s=>!same.includes(s)))
  .sort((a,b)=>((a[2]===H)-(b[2]===H))||(fresh(b)-fresh(a))||(near(a)-near(b))).slice(0,Math.max(2,4-same.length));
const my=mine().filter(id=>id!==me).slice(0,4).map(id=>BY[id]);
box.firstElementChild.innerHTML='<h2>השיר הבא</h2><div class="ml">'+link(box,next,' next')+'</div>'+
  (same.length?`<h3>שירים נוספים ל${E(H)}</h3><div class="ml">`+same.map(x=>link(box,x)).join('')+'</div>':'')+
  '<h3>שירים נוספים</h3><div class="ml">'+rest.map(x=>link(box,x)).join('')+'</div>'+
  (my.length?'<h3>השירים שלי</h3><div class="ml">'+my.map(x=>link(box,x)).join('')+'</div>':'');
})();
'''
ACCOUNT=('--main' not in sys.argv) or json.load(open('dev/features.json'))['features'].get('account',False)   # 'החשבון שלי' — beta now, production once approved
def list_js(data):
    """difficulty = how many different notes the song uses + how many of them are sharps/flats (counted double) + length"""
    def diff(x):
        ns=data[x]['notes'];u={(n['d'],n['a']) for n in ns};return level(data[x])[0]   # the same score as the level shown on the pages
    rows=[[x,data[x]['t'],PAGES[x].get('holiday',''),HOL_COL.get(PAGES[x].get('holiday',''),'#f28c28'),round(diff(x),1)] for x in order()]
    return (ACCTJS+'ACCT.auto();\n' if ACCOUNT else '')+LIST_JS.replace('__SONGS__',json.dumps(rows,ensure_ascii=False))
data=asyncio.run(grab())
if '--rec' in sys.argv:   # report: every key's recorder score and the chosen key (lower = easier; None = never)
    for x in PAGES:
        d=data[x];KS=[v for v in d['vars'] if not v.get('short') and not v.get('mid')]
        k=rec_key(d);print(f"{d['t']:<28}",' '.join(f"{v['k']}:{rec_score(v)}" for v in KS),'->',k,'' if k is None else rec_level(next(v for v in KS if (v['k'] or '')==k),d['t']),level(d)[1])
    sys.exit()
OUT='beta/shirim'
PIANO2=('--main' not in sys.argv) or json.load(open('dev/features.json')).get('site',{}).get('piano2',False)   # the new piano sound (Dec 2026) — beta now, production once approved
MIDMONO=('--main' not in sys.argv) or json.load(open('dev/features.json')).get('site',{}).get('midmono',False)   # intermediate songs open without colours (Mali 9.12) — beta now, production once approved
JUMP=('--main' not in sys.argv) or json.load(open('dev/features.json')).get('site',{}).get('jump',False)   # tap a note to start from it / jump there (Mali 10.12) — beta now, production once approved
PICS=('--main' not in sys.argv) or json.load(open('dev/features.json')).get('site',{}).get('songimg',False)   # production pages get the song pictures only once Mali approves (features.json site.songimg)
if '--main' in sys.argv:   # for build_main: the same pages, but only the songs approved for production, into beta/shirim-main (same depth, same paths)
    MAIN=eval(re.search(r"MAIN_SONGS=(\[[^\]]*\])",open('dev/build_main.py').read()).group(1))
    PAGES={k:v for k,v in PAGES.items() if data[k] and data[k]['t'] in MAIN};OUT='beta/shirim-main'
    import shutil;shutil.rmtree(OUT,ignore_errors=True);os.makedirs(OUT)
import hashlib
LJ=list_js(data);LIST_V=hashlib.md5(LJ.encode()).hexdigest()[:8]
open(f'{OUT}/list.js','w').write(LJ);print(f'wrote {OUT}/list.js')
HTML={sid:page(sid,P,data[sid],more_songs(sid,data)) for sid,P in PAGES.items() if data[sid] or sys.exit('no song with id '+sid)}
# ---- what is the same on every song page goes to shared files (the browser loads them once for all songs) ----
def cut(t,a,b):
    i=t.index(a)+len(a);j=t.index(b,i);return t[i:j],t[:i-len(a)],t[j+len(b):]
CSS=set();JS=set()
for sid,t in HTML.items():
    css,pre,post=cut(t,'<style>\n','</style>');CSS.add(css);t=pre+'@@CSS@@'+post
    js,pre,post=cut(t,'<script>\nlet SEQ=','\n</script>');JS.add('let SEQ='+js);t=pre+'@@JS@@'+post
    HTML[sid]=t
assert len(CSS)==1 and len(JS)==1,'the style or code differs between song pages - it must not hold anything page-specific'
CSS=CSS.pop();JS=JS.pop()
open(f'{OUT}/song.css','w').write('/* shared by every song page - built by dev/song_pages.py, do not edit by hand */\n'+CSS)
open(f'{OUT}/song.js','w').write('// shared by every song page - built by dev/song_pages.py, do not edit by hand. The page gives PAGE = {id, bpm, notes, kd, root, game, more}.\n'+JS+'\n')
vh=lambda x:hashlib.md5(x.encode()).hexdigest()[:8]
# ---- the music: shapes that repeat (the clef, note heads, rests, flags…) are drawn once per page and reused ----
GLYPH=re.compile(r'<path( class="[^"]*")? d="([^"]+)"( fill="[^"]*" transform="translate)')
from collections import Counter
cnt=Counter(m.group(2) for t in list(HTML.values())+list(SHEETS.values())+list(ZOOM.values()) for m in GLYPH.finditer(t))
GID={d:f'g{i}' for i,(d,n) in enumerate(cnt.most_common()) if n>1}
def reuse(t,used):
    def f(m):
        d=m.group(2)
        if d not in GID:return m.group(0)
        used.add(d);return f'<use{m.group(1) or ""} href="#{GID[d]}"{m.group(3)}'
    return GLYPH.sub(f,t)
os.makedirs(f'{OUT}/sheets',exist_ok=True)
for sid,t in HTML.items():
    used=set();t=reuse(t,used);more=reuse(SHEETS[sid],used);zm=reuse(ZOOM[sid],used)
    defs='<svg class="defs" width="0" height="0" style="position:absolute" aria-hidden="true"><defs>'+''.join(f'<path id="{GID[d]}" d="{d}"/>' for d in sorted(used,key=lambda d:GID[d]))+'</defs></svg>'
    t=t.replace('@@CSS@@',f'<link rel="stylesheet" href="../song.css?v={vh(CSS)}">',1)
    t=t.replace('@@JS@@',f'<script src="../song.js?v={vh(JS)}"></script>',1)
    t=t.replace('<body>\n','<body>\n'+defs+'\n',1)
    # the sheets files carry a fingerprint too (Mali 11.12: a page newer than its cached sheets file showed an empty sheet)
    t=t.replace(f'"more": "../sheets/{sid}.html"',f'"more": "../sheets/{sid}.html?v={vh(more)}", "zv": "{vh(zm)}"',1)
    os.makedirs(f'{OUT}/{sid}',exist_ok=True)
    open(f'{OUT}/{sid}/index.html','w').write(t);open(f'{OUT}/sheets/{sid}.html','w').write(more);open(f'{OUT}/sheets/{sid}-z.html','w').write(zm)
    print('wrote',f'{OUT}/{sid}/index.html',len(t)//1024,'KB + sheets',len(more)//1024,'KB')
HOLPAGES.update(h for h in HOLS if sum(1 for x in PAGES if PAGES[x].get('holiday','')==h)>=2)
LEVEL_T={'מתחילים':dict(title='תווים למתחילים – שירים קלים עם שמות התווים, להדפסה ולנגינה',
    desc='תווים למתחילים: שירים קלים ומוכרים, עם שם מתחת לכל תו – להאזנה, להדפסה ולנגינה בפסנתר, בחליל או בכל כלי.',h1='תווים למתחילים',
    p='שירים קלים ומוכרים לנגינה ראשונה: מעט תווים שונים, בלי קפיצות גדולות, ובלי הרבה דיאזים ובמולים. מתחת לכל תו מופיע השם שלו.'),
  'בינוני':dict(title='תווים ברמה בינונית – שירים עם שמות התווים, להדפסה ולנגינה',
    desc='תווים ברמה בינונית: שירים מוכרים עם שם מתחת לכל תו, לנגנים שכבר מכירים את התווים – להאזנה, להדפסה ולנגינה.',h1='תווים ברמה בינונית',
    p='שירים לנגנים שכבר מכירים את התווים: טווח רחב יותר, קפיצות, תווים קצרים, ולפעמים דיאז או במול. מתחת לכל תו מופיע השם שלו.'),
  'מתקדם':dict(title='תווים למתקדמים – שירים עם שמות התווים, להדפסה ולנגינה',
    desc='תווים למתקדמים: שירים ויצירות עם שם מתחת לכל תו, עם יותר דיאזים ובמולים וקצב מורכב – להאזנה, להדפסה ולנגינה.',h1='תווים למתקדמים',
    p='שירים ויצירות לנגנים מנוסים: יותר דיאזים ובמולים, טווח רחב וקצב מורכב יותר. מתחת לכל תו מופיע השם שלו.')}
for l,(f,_) in LEVELS.items():
    if not any(level(data[x])[1]==l for x in PAGES):   # no songs at this level yet (מתקדם, 8.12): no page, no button
        if os.path.exists(f'{OUT}/{f}'):os.remove(f'{OUT}/{f}')
        continue
    T=dict(LEVEL_T[l],canon=f'{SITE}shirim/{f}')
    open(f'{OUT}/{f}','w').write(index(data,l,T));print(f'wrote {OUT}/{f}')
for h,sl in HOLS.items():   # one page per holiday with 2+ songs (Mali 9.12, beta, switch holpages): 'תווים לשירי חנוכה' etc. — big Google searches before every holiday
    f=f'{OUT}/hag-{sl}.html'
    if h not in HOLPAGES:
        if os.path.exists(f):os.remove(f)
        continue
    ids=[x for x in PAGES if PAGES[x].get('holiday','')==h];names=', '.join(data[x]['t'] for x in ids[:3])
    H1=hol_h1(h);what='היצירות' if h.startswith('מוזיקה') else 'שירי '+h
    T=dict(title=f'{H1} – {names} ועוד, עם שמות התווים',desc=f'{H1}: {names} ועוד – עם שם מתחת לכל תו, להאזנה, להדפסה ולנגינה בכל כלי.',
           canon=f'{SITE}shirim/hag-{sl}.html',h1=H1,p=f'כל {what} באתר במקום אחד: {names} ועוד. מתחת לכל תו מופיע השם שלו, ואפשר להאזין, להדפיס ולתרגל במשחק.')
    open(f,'w').write(index(data,None,T,hol=h));print('wrote',f)
open(f'{OUT}/index.html','w').write(index(data));print(f'wrote {OUT}/index.html')
# recorder page (Mali 11.12, beta, switch recorder): ONE page listing the songs that suit a recorder; each opens its usual page in the recorder key
REC={x:k for x in PAGES if (k:=rec_key(data[x])) is not None}
open(f'{OUT}/halilit.html','w').write(index(data,None,dict(title='תווים לחלילית – שירים עם שמות התווים, בסולם שנוח לחלילית',
    desc='תווים לחלילית בחינם: שירי חגים, שיר השמחה ועוד – כל שיר בסולם שנוח לנגן בחלילית, עם שם מתחת לכל תו. להאזנה, להדפסה ולנגינה.',
    canon=f'{SITE}shirim/halilit.html',h1='תווים לחלילית',
    p='שירים ומנגינות מוכרות בעיבודים המותאמים לנגינה בחלילית, עם שמות התווים לקריאה נוחה וללמידה עצמאית. מתאים למתחילים ולכל מי שרוצה ליהנות מנגינה ותרגול. אפשר להאזין לשירים, להדפיס את התווים ולתרגל במשחק קריאת התווים.'),rec=REC).replace(' שירים · לכל שיר אפשר להאזין, להדפיס ולתרגל במשחק</span>',' שירים</span>',1).replace('<span class="count">','<a class="glink" href="#guide">טבלת אצבועים לחלילית ↓</a><br><span class="count">',1).replace('<section class="ext"',REC_GUIDE+'<section class="ext"',1).replace('</style>',REC_CSS+'</style>',1))
print(f'wrote {OUT}/halilit.html',len(REC),'songs')
# contact page (Mali, 8.12): the list page's frame with a form instead of the songs; messages go to her e-mail through Formspree (her form xaejnjnl)
FORM='https://formspree.io/f/xaejnjnl'
def contact():
    t=index(data,None,dict(title='צור קשר',desc='שאלה, הערה או בקשה לשיר? כתבו לנו.',canon=f'{SITE}shirim/contact.html',h1='צור קשר',p=''))
    i=t.index('<section class="hero"');j=t.index('</main>')+len('</main>')
    body=f"""<section class="hero" aria-labelledby="pageTitle"><div class="hin"><div><h1 id="pageTitle">צור קשר</h1>
<p>שאלה, הערה, טעות בתווים או בקשה לשיר? נשמח לשמוע.</p></div></div></section>
<main><form id="cf" class="cf" action="{FORM}" method="POST">
<label>שם<input name="name" autocomplete="name"></label>
<label>מייל (לא חובה)<input name="email" type="email" autocomplete="email" dir="ltr"></label>
<label>ההודעה<textarea name="message" rows="6" required></textarea></label>
<input type="text" name="_gotcha" tabindex="-1" autocomplete="off" class="hp" aria-hidden="true">
<input type="hidden" name="_subject" value="הודעה מאתר רה דיאז">
<button type="submit">שליחה</button><p class="st" role="status"></p></form></main>
<script>(function(){{var f=document.getElementById('cf'),st=f.querySelector('.st'),b=f.querySelector('button');
f.addEventListener('submit',function(e){{e.preventDefault();b.disabled=true;st.textContent='שולח…';
fetch(f.action,{{method:'POST',body:new FormData(f),headers:{{Accept:'application/json'}}}}).then(function(r){{if(!r.ok)throw 0;
f.innerHTML='<div class="ok"><span class="tick" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg></span><b>תודה!</b><span>ההודעה נשלחה</span></div>'}}).catch(function(){{b.disabled=false;st.textContent='משהו השתבש. נסו שוב בעוד רגע.'}})}})}})();</script>"""
    css=""".cf{max-width:560px;display:flex;flex-direction:column;gap:14px;margin:6px 0 30px}.cf label{display:flex;flex-direction:column;gap:6px;font-weight:500}
.cf input,.cf textarea{font:inherit;font-size:16px;padding:11px 13px;border:1.5px solid #1f234024;border-radius:12px;background:#fff;color:#1f2340}
.cf input:focus,.cf textarea:focus{outline:none;border-color:#2fa6d8}.cf .hp{display:none}
.cf button{align-self:flex-start;font:inherit;font-weight:700;font-size:17px;background:#ffc928;border:0;border-radius:999px;padding:11px 28px;cursor:pointer;color:#1f2340}
.cf button:disabled{opacity:.6}.cf .st{margin:0;font-size:15px;opacity:.8}.cf .ok{display:flex;flex-direction:column;align-items:center;text-align:center;gap:4px;background:#fff;border-radius:22px;padding:34px 24px 30px;box-shadow:0 4px 22px #1f234014;border-top:5px solid #3fae5a;animation:okIn .5s cubic-bezier(.45,0,.2,1)}.cf .ok .tick{width:58px;height:58px;border-radius:50%;background:#3fae5a1f;display:grid;place-items:center;margin-bottom:8px}.cf .ok svg{width:32px;height:32px;fill:none;stroke:#3fae5a;stroke-width:2.6;stroke-linecap:round;stroke-linejoin:round}.cf .ok b{font-size:28px;line-height:1.2}.cf .ok span:last-child{font-size:18px;opacity:.75}@keyframes okIn{from{opacity:0;transform:translateY(8px)}to{opacity:1;transform:none}}
</style>"""
    t=t[:i]+body+t[j:]
    return t.replace('</style>',css,1)
open(f'{OUT}/contact.html','w').write(contact());print(f'wrote {OUT}/contact.html')
def access():   # accessibility statement (הצהרת נגישות), Mali 9.12 — coordinator: מלי ארואסטי, mali.aroesti@gmail.com
    t=index(data,None,dict(title='הצהרת נגישות',desc='הצהרת הנגישות של אתר רה דיאז ומשחק קריאת התווים תו-לי.',canon=f'{SITE}shirim/access.html',h1='הצהרת נגישות',p=''))
    i=t.index('<section class="hero"');j=t.index('</main>')+len('</main>')
    body="""<section class="hero" aria-labelledby="pageTitle"><div class="hin"><div><h1 id="pageTitle">הצהרת נגישות</h1>
<p>אתר רה דיאז ומשחק קריאת התווים תו-לי נבנו כך שכל אחד יוכל להשתמש בהם, גם אנשים עם מוגבלות.</p></div></div></section>
<main class="doc">
<p>ההצהרה חלה על rediez.co.il, על עמודי השירים ועל משחק קריאת התווים תו-לי.</p>
<h2>רמת הנגישות</h2>
<p>האתר הונגש לפי תקנות שוויון זכויות לאנשים עם מוגבלות (התאמות נגישות לשירות), התשע"ג–2013, ולפי התקן הישראלי ת"י 5568, המבוסס על הנחיות WCAG 2.1 ברמה AA. ההתאמות נבנו בתוך האתר עצמו, בלי תוסף נגישות חיצוני.</p>
<h2>מה נעשה באתר</h2>
<ul>
<li>אפשר לגלוש בכל האתר עם המקלדת בלבד: Tab למעבר בין כפתורים, Enter או רווח ללחיצה, ו־Esc לסגירת חלון המשחק.</li>
<li>בראש כל עמוד שיר יש קישור "לדלג לתווים", שמופיע במעבר עם המקלדת.</li>
<li>לכל כפתור יש שם שקורא מסך מקריא. קורא המסך גם אומר איזה סולם, איזו גרסה ואיזה כלי נבחרו.</li>
<li>הטקסטים כתובים בניגודיות מספקת בין הכתב לרקע, ואפשר להגדיל אותם עם הגדלת הדפדפן בלי לאבד תוכן.</li>
<li>למי שביקש מהמכשיר שלו פחות תנועה, העמוד לא גולל בהחלקה.</li>
<li>האתר מותאם לטלפון ולמחשב, ולדפדפנים הנפוצים.</li>
<li>מתחת לכל שיר מופיעה רשימת התווים שלו בטקסט, כך שאפשר להקריא אותה.</li>
</ul>
<h2>מה עדיין לא נגיש עד הסוף</h2>
<ul>
<li>דף התווים הוא ציור של חמשה, וקורא מסך לא יכול לקרוא אותו תו אחרי תו. במקומו אפשר להיעזר ברשימת התווים שמתחת לשיר.</li>
<li>המשחק מבוסס על קריאת תווים בעין, ולכן הוא לא מתאים לאנשים עיוורים. אפשר לשחק בו עם המקלדת ועם המקלדת שעל המסך.</li>
<li>הסרטונים מיוטיוב שבעמודי השירים שייכים לערוצים אחרים, ואין לנו שליטה על הכתוביות שלהם.</li>
</ul>
<h2>נתקלתם בבעיה?</h2>
<p>אם משהו באתר לא נגיש לכם, נשמח לשמוע ולתקן. כדאי לכתוב באיזה עמוד הבעיה, מה ניסיתם לעשות, ובאיזה דפדפן או טכנולוגיה מסייעת השתמשתם.</p>
<p><b>רכזת הנגישות:</b> מלי ארואסטי<br><b>מייל:</b> <a href="mailto:mali.aroesti@gmail.com" dir="ltr">mali.aroesti@gmail.com</a><br>אפשר לפנות גם דרך <a href="contact.html">טופס צור קשר</a>.</p>
<p><b>הצהרת הנגישות עודכנה בתאריך 09/12/2026</b></p>
</main>"""
    css=""".doc{line-height:1.7;font-size:17px;padding-bottom:34px}.doc>*{max-width:720px}.doc h2{font-size:21px;margin:26px 0 8px;display:block}.doc h2::before{display:none}.doc ul{padding-inline-start:22px;margin:0}.doc li{margin:4px 0}.doc a{color:#1a6f9a}
</style>"""
    t=t[:i]+body+t[j:]
    return t.replace('</style>',css,1)
open(f'{OUT}/access.html','w').write(access());print(f'wrote {OUT}/access.html')

def legal(fn,title,desc,h1,lead,body):   # terms of use + privacy policy (Mali 10.12, like tavisraeli.co.il; switch legal) — same frame as the accessibility statement
    t=index(data,None,dict(title=title,desc=desc,canon=f'{SITE}shirim/{fn}',h1=h1,p=''))
    i=t.index('<section class="hero"');j=t.index('</main>')+len('</main>')
    t=t[:i]+f'<section class="hero" aria-labelledby="pageTitle"><div class="hin"><div><h1 id="pageTitle">{h1}</h1>\n<p>{lead}</p></div></div></section>\n<main class="doc">\n{body}\n</main>'+t[j:]
    return t.replace('</style>',""".doc{line-height:1.7;font-size:17px;padding-bottom:34px}.doc>*{max-width:720px}.doc h2{font-size:21px;margin:26px 0 8px;display:block}.doc h2::before{display:none}.doc ul{padding-inline-start:22px;margin:0}.doc li{margin:4px 0}.doc a{color:#1a6f9a}
</style>""",1)
MAIL='<a href="mailto:mali.aroesti@gmail.com" dir="ltr">mali.aroesti@gmail.com</a>'
TERMS=f"""<h2>כללי</h2>
<p>אתר רה דיאז (rediez.co.il) ומשחק קריאת התווים תו-לי נועדו להנגיש את עולם המוזיקה ולאפשר לימוד ותרגול של קריאת תווים. השימוש באתר ובמשחק ניתן ללא תשלום וכפוף לתנאי השימוש המפורטים בתקנון זה.</p>
<h2>זכויות יוצרים ושימוש בתכנים</h2>
<p>המנגינות המוצגות באתר נבחרו מתוך יצירות עממיות ויצירות המצויות בנחלת הכלל. מילות שירים מוצגות כאשר הן מצויות בנחלת הכלל.</p>
<p>הזכויות בתכנים המקוריים שנוצרו עבור האתר, ובהם העיבודים, דפי התווים, הטקסטים, העיצוב, האיורים והמשחק, שמורות לרה דיאז, ככל שקיימות זכויות בתכנים אלה ובכפוף לזכויות צדדים שלישיים ולתנאי הרישיונות החלים עליהם.</p>
<p>ניתן להוריד ולהדפיס את דפי התווים לשימוש אישי ולצורכי לימוד והוראה, לרבות בשיעורים פרטיים ובכיתות לימוד. אין למכור את דפי התווים או לפרסם מחדש את התכנים המקוריים של האתר ללא קבלת אישור מראש. אין בהגבלה זו כדי לגרוע מהזכות להשתמש ביצירות המצויות בנחלת הכלל.</p>
<p>הסרטונים המופיעים בעמודי השירים מוטמעים מיוטיוב. הזכויות בסרטונים שמורות לבעלי הזכויות בהם.</p>
<h2>היכל התהילה</h2>
<p>הכינויים הנבחרים להיכל התהילה גלויים למשתמשי האתר. מומלץ לבחור בכינוי שאינו כולל שם מלא, פרטים מזהים או מידע אישי. אין להשתמש בכינויים פוגעניים או בלתי הולמים. הנהלת האתר רשאית להסיר כינויים שאינם עומדים בתנאים אלה.</p>
<h2>אחריות</h2>
<p>אנו משתדלים להציג תווים ותכנים מדויקים, אך ייתכנו טעויות או אי־דיוקים. אם נתקלתם בטעות, נשמח לקבל את פנייתכם ולבדוק אותה. התכנים והשירותים באתר מוצעים כפי שהם, והשימוש בהם הוא באחריות המשתמש, בכפוף להוראות הדין.</p>
<h2>עדכונים ושינויים</h2>
<p>הנהלת האתר רשאית לעדכן מעת לעת את התכנים, השירותים ותנאי השימוש באתר. על השימוש באתר ועל תקנון זה חלים דיני מדינת ישראל.</p>
<h2>קרדיטים ורישיונות</h2>
<ul>
<li>צלילי הפסנתר והחלילית: MS Basic של MuseScore (S. Christian Collins), על בסיס FluidR3 (Frank Wen) ו־FluidR3Mono (Michael Cowgill), ברישיון MIT.</li>
<li>גופן התווים: Bravura של Steinberg, ברישיון SIL Open Font License.</li>
</ul>
<h2>יצירת קשר</h2>
<p>לשאלות, הערות, דיווח על טעויות או בירורים בנושא זכויות יוצרים, ניתן לפנות למלי ארואסטי:<br>{MAIL} · <a href="contact.html">טופס יצירת קשר</a></p>
<p><b>עדכון אחרון: 10.12.2026</b></p>"""
PRIV=f"""<h2>כללי</h2>
<p>אתר רה דיאז (rediez.co.il) ומשחק קריאת התווים תו-לי זמינים לשימוש ללא חובת הרשמה. האתר אינו משתמש בעוגיות לצורכי פרסום ואינו מוכר מידע אישי לצדדים שלישיים.</p>
<h2>איסוף מידע והשימוש בו</h2>
<ul>
<li><b>שמירה מקומית במכשיר –</b> ההתקדמות במשחק, פרטי הפרופיל, ההגדרות והשירים שנוגנו נשמרים בדפדפן במכשיר המשתמש. ניתן למחוק מידע זה באמצעות הגדרות הדפדפן.</li>
<li><b>טופס יצירת קשר –</b> השם, כתובת הדואר האלקטרוני ותוכן ההודעה מועברים באמצעות שירות חיצוני לטפסים ומשמשים לצורך טיפול בפנייה ומתן מענה. מסירת המידע היא מרצון.</li>
<li><b>היכל התהילה –</b> ההצטרפות היא לבחירת המשתמש. הכינוי, הדמות שנבחרה, הרמה והיקף התרגול נשמרים בחשבון אנונימי אצל ספק שירותי ענן. הכינוי וההישגים המוצגים בהיכל התהילה גלויים למשתמשי האתר. מומלץ לבחור בכינוי שאינו כולל שם מלא או פרטים מזהים, במיוחד כשמדובר בילדים.</li>
<li><b>נתוני שימוש באתר –</b> האתר משתמש בשירות חיצוני למדידת ביקורים וקבלת נתונים סטטיסטיים כלליים, כגון העמודים שנצפו ומקורות ההגעה לאתר. המדידה מתבצעת ללא שימוש בעוגיות וללא זיהוי אישי מכוון של המשתמשים.</li>
</ul>
<h2>שימוש במיקרופון</h2>
<p>במצב הקשבה, ובכפוף להרשאת המשתמש בדפדפן, נעשה שימוש במיקרופון לצורך זיהוי התווים המנוגנים. עיבוד הצליל מתבצע במכשיר עצמו, ללא הקלטה, שמירה או העברה של השמע לשרתים חיצוניים. ניתן לבטל את ההרשאה בהגדרות הדפדפן.</p>
<h2>סרטונים ושירותים חיצוניים</h2>
<p>הסרטונים באתר מוטמעים באמצעות youtube-nocookie.com ונטענים בעת ההגעה אליהם בעמוד. בעת טעינת הסרטון או הפעלתו עשוי YouTube לעבד מידע בהתאם למדיניות הפרטיות שלו.</p>
<p>ספקי השירותים החיצוניים שהאתר נעזר בהם, כגון אחסון האתר, טופס יצירת הקשר, היכל התהילה ומדידת הביקורים, עשויים לעבד ולשמור מידע בשרתים מחוץ לישראל, בהתאם למדיניות הפרטיות שלהם.</p>
<h2>זכויות המשתמש ויצירת קשר</h2>
<p>ניתן לפנות בבקשה לעיין במידע אישי, לתקנו או למחוק אותו, לרבות מידע הקשור להיכל התהילה או לפנייה שנשלחה באמצעות טופס יצירת הקשר, בכפוף להוראות הדין וליכולת לזהות את המידע הרלוונטי. לפניות בנושא פרטיות: מלי ארואסטי, {MAIL}</p>
<p><b>עדכון אחרון: 10.12.2026</b></p>"""
LEGAL_ON=('--main' not in sys.argv) or json.load(open('dev/features.json'))['features'].get('legal',False)   # production: only once Mali approves
if LEGAL_ON:
  open(f'{OUT}/terms.html','w').write(legal('terms.html','תקנון','תקנון האתר רה דיאז ומשחק קריאת התווים תו-לי: שימוש בתווים, זכויות יוצרים וקרדיטים.','תקנון האתר','תנאי השימוש באתר, בתכנים ובמשחק קריאת התווים.',TERMS));print(f'wrote {OUT}/terms.html')
  open(f'{OUT}/privacy.html','w').write(legal('privacy.html','מדיניות פרטיות','מדיניות הפרטיות של רה דיאז ומשחק תו-לי: מה נשמר, איפה, ומה לא אוספים.','מדיניות פרטיות','מידע על איסוף, שמירה ושימוש במידע במסגרת האתר ומשחק קריאת התווים.',PRIV));print(f'wrote {OUT}/privacy.html')

# blank sheet-music pages (Mali 11.12): the old Re Diez post /דפי_תווים/ (2012) brought back in the site's style, with ALL its 14 PDFs as they were.
# The PDFs + small previews live in beta/shirim/blank/ (same file names as on the old site: /wp-content/uploads/2012/08/<name>.pdf). Switch 'blank'.
BLANK=[   # (group, [(file without .pdf, title, details)]) — Mali's own words from the old post (11.12: keep her text)
 ('חמשות',[
  ('דפי_תווים_ריקים','דף תווים נקי','בלי מפתח, בלי חלוקה לתיבות ובלי משקל (מומלץ)'),
  ('no_clef_no_bars_no_time','דף תווים נקי','בלי מפתח, בלי חלוקה לתיבות ובלי משקל'),
  ('no_clef_no_bars_no_time_130','דף תווים ענק','מתאים לילדים, בלי מפתח, בלי חלוקה לתיבות ובלי משקל'),
  ('sol_no_bars_no_time','דף תווים במפתח סול','בלי חלוקה לתיבות ובלי משקל'),
  ('sol_bars_32_no_time','דף תווים במפתח סול עם 32 תיבות','בלי משקל'),
  ('fa_no_bars_no_time','דף תווים במפתח פה','בלי חלוקה לתיבות ובלי משקל'),
  ('fa_bars_32_no_time','דף תווים במפתח פה עם 32 תיבות','בלי משקל'),
  ('מחברת-תווים','מחברת תווים פשוטה כמו של פעם','לאורך'),
 ]),
 ('פסנתר',[
  ('דף-תווים-לפסנתר','דף תווים לפסנתר','שתי חמשות, אחת במפתח סול ואחת במפתח פה'),
 ]),
 ('גיטרה',[
  ('guitar_no_bars_no_time','דף טאבים לגיטרה','בלי חלוקה לתיבות ובלי משקל'),
  ('guitar_no_clef_no_bars_no_time','דף תווים לגיטרה (6 שורות)','בלי מפתח, בלי חלוקה לתיבות ובלי משקל'),
  ('guitar_no_clef_no_bars_no_time_130','דף תווים ענק לגיטרה','מתאים במיוחד לילדים, בלי מפתח, בלי חלוקה לתיבות ובלי משקל'),
 ]),
 ('תופים',[
  ('drums_no_bars_no_time','דף תווים לתופים','בלי חלוקה לתיבות ובלי משקל'),
  ('drums_bars_32_no_time','דף תווים לתופים עם 32 תיבות','בלי משקל'),
 ]),
]
def blank():
    E=html.escape
    t=index(data,None,dict(title='דפי תווים ריקים להורדה והדפסה – חמשות, פסנתר, טאבים לגיטרה',
        desc='דפי תווים ריקים בחינם להורדה והדפסה: חמשות במפתח סול ובמפתח פה, דף לפסנתר, טאבים לגיטרה, דף לתופים ודפים גדולים לילדים.',
        canon=f'{SITE}shirim/blank.html',h1='דפי תווים ריקים',p=''))
    i=t.index('<section class="hero"');j=t.index('</main>')+len('</main>')
    groups=''
    for g,items in BLANK:
        groups+=f'<section class="bg" aria-labelledby="b-{E(g)}"><h2 id="b-{E(g)}">{E(g)}</h2><ul class="bl">'
        for f,ti,dt in items:
            groups+=(f'<li><a href="blank/{f}.pdf" download="{E(ti)} – רה דיאז.pdf"><span class="th"><img src="blank/{f}.webp" alt="" width="180" height="233" loading="lazy"></span>'
                     f'<b>{E(ti)}</b><small>{E(dt)}</small><em><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 4v11m0 0l-4.5-4.5M12 15l4.5-4.5M5 19.5h14"/></svg>הורדה · PDF</em></a></li>')
        groups+='</ul></section>'
    body=f"""<section class="hero" aria-labelledby="pageTitle"><div class="hin"><div><h1 id="pageTitle">דפי תווים ריקים להורדה והדפסה</h1>
<p>פעם היינו הולכים לחנות וקונים מחברת תווים. אני זוכרת את המחברת הראשונה שלי, המחברת של חלילית, שהיא חצי עמוד ומתפרסת על הצד, עם שורות גדולות כאלו.</p>
<p>אחרי כמה שנים כבר היה איזה טמפלט בוורד שהיה אפשר להדפיס. ועכשיו פשוט מחפשים באינטרנט לא יותר משתי דקות ומוצאים בדיוק מה שרוצים, עם הסולם המתאים והמפתח הנכון, אפילו את הקצב אפשר לקבוע.</p></div></div></section>
<main class="blank"><h2 class="bh">דפי תווים (חינם) להורדה והדפסה</h2>
<p class="bi">לפניכם רשימה של מגוון דפי תווים, מכל מיני סוגים, עם חמשה אחת או יותר. ניתן ללחוץ על הלינק ולהדפיס את הקובץ.</p>
{groups}
<section class="bt" aria-labelledby="b-tool"><h2 id="b-tool">כלי ליצירת דפי תווים</h2>
<p>אם זה לא מספיק, אז אפשר ליצור איזה דף תווים שרוצים מהאתר הזה – <a href="https://www.blanksheetmusic.net/" target="_blank" rel="noopener" dir="ltr">blanksheetmusic</a>. ניתן לקבוע באתר את:</p>
<ul><li>סוג המפתח, מפתח סול/פה/אלט/טנור והמון אופציות לגיטריסטים, טאבים של שישה מיתרים, חמישה מיתרים, ועוד כל מיני מספרי מיתרים שאפשר ליצור לגיטרה</li>
<li>ניתן ליצור מקבץ של חמשות, כמו זוג של מפתח סול ומפתח פה, מתאים לפסנתר</li>
<li>ניתן להגדיל את החמשה ולהקטין אותה כמה שרוצים, מתאים לילדים שמתחילים ללמוד</li>
<li>מספר החמשות בדף גם כן ניתן לבחירה, וניתן לשנות אותו מ־5 עד 15, כאשר ברירת המחדל היא 10</li>
<li>ניתן להוסיף משקל</li>
<li>ניתן לקבוע את מספר הדיאזים והבמולים בעמוד, לפי הסולם שאתה מעוניין</li></ul></section></main>"""
    css=""".blank{padding-bottom:34px}.blank .bg{margin:0 0 26px}.blank .bh{font-size:23px;margin:0 0 6px}.blank .bi{margin:0 0 22px;line-height:1.6}
.blank .bt{line-height:1.7;font-size:17px;margin-top:10px}.blank .bt ul{padding-inline-start:22px;margin:0}.blank .bt li{margin:4px 0}.blank .bt a{color:#1a6f9a}
.hero .hin p{max-width:none;margin-bottom:0}.hero .hin p+p{margin-top:10px}.blank h2{font-size:21px;margin:0 0 12px;display:block}.blank h2::before{display:none}
.bl{list-style:none;margin:0;padding:0;display:grid;grid-template-columns:repeat(auto-fill,minmax(190px,1fr));gap:18px}
.bl a{display:flex;flex-direction:column;gap:3px;color:inherit;text-decoration:none;height:100%}
.bl .th{display:block;background:#fff;border-radius:6px;box-shadow:0 1px 8px #1f234018;padding:6px;margin-bottom:8px;transition:transform .3s cubic-bezier(.45,0,.2,1),box-shadow .3s cubic-bezier(.45,0,.2,1)}
.bl img{display:block;width:100%;height:auto;aspect-ratio:612/792;object-fit:contain}
.bl a:hover .th,.bl a:focus-visible .th{transform:translateY(-3px);box-shadow:0 6px 18px #1f234024}
.bl b{font-size:17px;line-height:1.3}.bl small{font-size:14px;opacity:.75;line-height:1.4}
.bl em{margin-top:auto;padding-top:6px;font-style:normal;font-weight:600;font-size:15px;color:#1a6f9a;display:flex;align-items:center;gap:5px}
.bl em svg{width:18px;height:18px;fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round;stroke-linejoin:round}
@media (max-width:600px){.bl{grid-template-columns:1fr 1fr;gap:14px}.bl b{font-size:15.5px}.bl small{font-size:13px}}
@media (prefers-reduced-motion:reduce){.bl .th{transition:none}}
</style>"""
    t=t[:i]+body+t[j:]
    return t.replace('</style>',css,1)
open(f'{OUT}/blank.html','w').write(blank());print(f'wrote {OUT}/blank.html')
# קריאת תווים guide (Mali 11.12, beta only for now): dev/learn.py uses access.html above as its frame
subprocess.run([sys.executable,'dev/learn.py']+(['--main'] if '--main' in sys.argv else []),check=True)   # approved for production 11.12
