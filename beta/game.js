{
// feature switches: everything is on in the beta. A feature still being worked on is listed in dev/features.json,
// and the main build turns it off there until Mali approves it. In code: if(on(NAME)){...}; on HTML elements: the attribute data-feature=NAME
const FEAT={};const on=f=>FEAT[f]!==false;
const IMGDIR='../img/',SPR={};['happy','idea','confused','hiding','thinking','sad'].forEach(k=>SPR[k]=IMGDIR+'note-'+k+'.webp');SPR.hiding=document.getElementById('startImg').src;
// the piano starts downloading right away, in the background, so it's ready by the first key
// new piano (Dec 2026, switch piano2): sample set chosen by ?piano=sal|ms (beta, for comparing); see makePiano below
const P2=on('piano2'),PSET=(()=>{try{const q=new URLSearchParams(location.search).get('piano');if(q==='sal'||q==='ms'){sessionStorage.setItem('piano',q);return q}return sessionStorage.getItem('piano')||'ms'}catch(e){return 'ms'}})();
const PIANO_P=fetch('../sounds/'+(P2?'piano-'+PSET:'piano')+'.json').then(r=>{if(!r.ok)throw 0;return r.json()});PIANO_P.catch(()=>{});
const IM={};for(const k in SPR)IM[k]=new Image();
addEventListener('load',()=>setTimeout(()=>{for(const k in SPR)IM[k].src=SPR[k]},1500));   // the other drawings come later, quietly
const $=id=>document.getElementById(id);
const cv=$('cv'),g=cv.getContext('2d');
const NAMES=['דו','רה','מי','פה','סול','לה','סי'],OFF=[0,2,4,5,7,9,11];
const WHITE_PC=[0,2,4,5,7,9,11];
const mod=(a,n)=>((a%n)+n)%n;
// item: d = staff step from C4, a = accidental (-1 flat, +1 sharp)
const NAT=[...Array(13)].map((_,d)=>({d,a:0}));
const ACC=[{d:6,a:-1},{d:3,a:1},{d:2,a:-1},{d:0,a:1},{d:5,a:-1},{d:4,a:1}]; // סי♭ פה♯ מי♭ דו♯ לה♭ סול♯
const ITEMS=[...NAT,...ACC];
const MAXL=ITEMS.length-3,NEED=3;
const nm=n=>NAMES[mod(n.d,7)]+(n.a<0?'♭':n.a>0?'♯':'');
const longName=n=>NAMES[mod(n.d,7)]+(n.a<0?' במול':n.a>0?' דיאז':'');
const pc=n=>mod(OFF[mod(n.d,7)]+n.a,12);
const midi=n=>60+12*Math.floor(n.d/7)+OFF[mod(n.d,7)]+n.a;
const ease=p=>p<.5?4*p*p*p:1-(-2*p+2)**3/2;
const PAL={light:{s1:'#bfe2ff',s2:'#fff1c9',line:'#3a3f63',ink:'#1f2340',cloud:'rgba(255,255,255,.85)',deco:'rgba(58,63,99,.08)'},
           dark:{s1:'#141c36',s2:'#35295a',line:'#e8e2cc',ink:'#f3efe2',cloud:'rgba(255,255,255,.10)',deco:'rgba(255,255,255,.07)'}};
let P=PAL.light,BG=null;
function theme(){BG=null;const t=document.documentElement.dataset.theme;const d=t==='dark'||(t!=='light'&&matchMedia('(prefers-color-scheme: dark)').matches);P=d?PAL.dark:PAL.light}
theme();new MutationObserver(theme).observe(document.documentElement,{attributes:true,attributeFilter:['data-theme']});
matchMedia('(prefers-color-scheme: dark)').addEventListener?.('change',theme);

let W,H,gap,midY,charX,kbh;
function resize(){const r=Math.min(devicePixelRatio||1,innerWidth*innerHeight>1.2e6?1.25:2);BG=null;W=innerWidth;H=innerHeight;cv.width=W*r;cv.height=H*r;g.setTransform(r,0,0,r,0,0);
  kbh=Math.round(W>=1000?Math.max(120,Math.min(H*.24,200)):Math.max(84,Math.min(H*.17,140)));document.documentElement.style.setProperty('--kbh',kbh+'px');
  const A=H-kbh;gap=Math.max(22,Math.min(A*.075,W*.09,58));midY=Math.max(110+gap*6.5,A*.6);if(midY+gap*3.5>A)midY=A-gap*3.5;charX=Math.max(W*.3,gap*4.2);
  const tb=(document.querySelector('.top')||{getBoundingClientRect:()=>({bottom:76})}).getBoundingClientRect().bottom||76;
  charH=Math.max(64,Math.min(gap*2.3,120));const need=tb+8+charH+gap*3.9;if(need>midY&&need+gap*3.3<A)midY=need}
let charH=90;
addEventListener('resize',resize);resize();
const CLEF=new Path2D('M434 2Q464 -103 464 -170Q464 -223 427.0 -257.0Q390 -291 337 -291Q287 -291 250.0 -261.5Q213 -232 213 -190Q213 -160 233.5 -133.5Q254 -107 283.5 -107.0Q313 -107 331.5 -128.5Q350 -150 350 -178Q350 -240 280 -240Q298 -268 338 -268Q353 -268 368.5 -263.5Q384 -259 401.0 -248.0Q418 -237 428.5 -213.5Q439 -190 439 -157Q439 -136 411 -6Q389 -12 356 -12Q259 -12 189.5 60.0Q120 132 120 232Q120 267 131.5 303.0Q143 339 157.5 366.5Q172 394 200.5 428.5Q229 463 248.5 483.5Q268 504 303 539Q280 621 280 689Q280 779 313.0 839.5Q346 900 379 900Q389 900 401.5 887.0Q414 874 426.0 851.0Q438 828 446.5 790.5Q455 753 455 710Q455 551 342 447L368 329Q384 332 397 332Q458 332 500.0 282.5Q542 233 542 162Q542 44 434 2ZM426 746Q426 801 394 801Q358 801 333.0 748.0Q308 695 308 630Q308 588 321 557Q359 580 392.5 639.5Q426 699 426 746ZM498 128Q498 183 466.0 216.0Q434 249 383 249L428 23Q498 52 498 128ZM407 17 361 247Q334 241 311.5 214.0Q289 187 289 158Q289 143 295.0 128.5Q301 114 309.5 104.0Q318 94 327.0 86.0Q336 78 342.0 74.5Q348 71 348 71L340 66Q307 75 277.5 106.0Q248 137 248 184Q248 231 277.5 270.5Q307 310 343 323L325 430Q168 299 168 177Q168 104 223.0 55.0Q278 6 348 6Q365 6 407 17Z'); // treble clef outline (FreeSerif, GPL font exception); curl centre at y=190, 161 units per staff space
const yOf=d=>midY-(d-6)*gap/2;
const feetY=d=>yOf(d)+gap*.06;

// ---------- audio: piano built in, other instruments loaded from sounds/*.json ----------
const INSTS=[['piano','פסנתר'],['recorder','חלילית'],['xylophone','קסילופון'],['marimba','מרימבה'],['vibraphone','ויברפון'],['celesta','צ׳לסטה'],['harp','נבל'],['accordion','אקורדיון'],['music-box','תיבת נגינה'],['guitar','גיטרה'],['flute','חליל'],['violin','כינור']];
const SUSTAIN={accordion:1,flute:1,violin:1},LOUD={};
//PIANO — the piano engine, shared by the game and the song pages (dev/song_pages.py copies this block)
// A set = {m:[midi of each sample], d:[mp3 data URIs]}, one sample every 3 semitones (C2..C7); notes in between are
// the nearest sample played a little faster/slower. Each note: lowpass by loudness (soft = darker, like a real piano),
// held for its length, then the damper (a quick, smooth fade); a repeated key damps the earlier one; a light room echo.
// makePiano({wind:1}) = the same engine for a wind instrument (the recorder, Mali 12.12): no piano lowpass, a soft start,
// the sound loops while the note is held (whole notes are longer than the sample) and stops quickly, less room echo.
function makePiano(O={}){let M=null,B=null,bus=null,I=null;const live={},W=!!O.wind;
  function dec(AC,u){return new Promise(ok=>{try{const b=atob(u.split(',')[1]),a=new Uint8Array(b.length);for(let j=0;j<b.length;j++)a[j]=b.charCodeAt(j);AC.decodeAudioData(a.buffer,ok,()=>ok(null))}catch(e){ok(null)}})}
  function room(AC){const sr=AC.sampleRate,n=Math.round(sr*1.6),ir=AC.createBuffer(2,n,sr);let seed=7;const rnd=()=>(seed=(seed*16807)%2147483647)/2147483647*2-1;
    for(let c=0;c<2;c++){const d=ir.getChannelData(c);let lp=0;for(let i=0;i<n;i++){const t=i/sr;if(t<.012)continue;lp+=(rnd()-lp)*Math.max(.08,.55-t*.3);d[i]=lp*Math.exp(-t/.28)}}
    return ir}
  function out(AC,dest){if(bus&&bus.AC===AC&&bus.dest===dest)return bus;const dry=AC.createGain(),cv=AC.createConvolver(),wet=AC.createGain();
    cv.buffer=room(AC);wet.gain.value=.5;const lvl=AC.createGain();lvl.gain.value=.6;   // .6: as loud as the game's other instruments (the old piano was softer, and much softer at the top)
    dry.connect(lvl);cv.connect(wet);wet.connect(lvl);lvl.connect(dest);return bus={AC,dest,dry,cv,lvl}}
  function damp(v,t){try{v.g.gain.cancelScheduledValues(t);v.g.gain.setTargetAtTime(0,t,.03);v.src.stop(t+.25)}catch(e){}}
  return {
    init(AC,set){return I||(I=(M=set.m,Promise.all(set.d.map(u=>dec(AC,u))).then(b=>{B=b})))},
    ready:()=>!!B,
    // m = midi, t = start (AudioContext time), dur = seconds the key is held, vel 0..1
    note(AC,dest,m,t,dur=1.1,vel=.8){if(!B)return null;let k=0;M.forEach((x,i)=>{if(Math.abs(x-m)<Math.abs(M[k]-m))k=i});const buf=B[k];if(!buf)return null;
      const o=out(AC,dest),src=AC.createBufferSource(),f=AC.createBiquadFilter(),g=AC.createGain(),send=AC.createGain();
      src.buffer=buf;src.playbackRate.value=2**((m-M[k])/12);
      f.type='lowpass';f.Q.value=0;f.frequency.value=W?16000:Math.min(16000,(900+vel*vel*7000)*2**((m-60)/24));
      if(W){const p=1/(440*2**((M[k]-69)/12));src.loop=true;src.loopStart=1.1;src.loopEnd=1.1+Math.round(1.3/p)*p;vel*=.6}   // loop whole waves of the sample's own note, so the join doesn't click
      const off=t+Math.max(.1,dur),end=W?off+.3:Math.min(off+.7,t+buf.duration/src.playbackRate.value);
      g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(vel,t+(W?.025:.004));g.gain.setValueAtTime(vel,off);g.gain.setTargetAtTime(0,off,W?.035:.11);
      send.gain.value=W?.35:.7;src.connect(f);f.connect(g);g.connect(o.dry);g.connect(send);send.connect(o.cv);
      if(live[m]&&live[m].t<t&&live[m].end>t)damp(live[m],t);
      src.start(t);src.stop(Math.max(t+.05,end));const v={src,g,end,t};if(!live[m]||live[m].t<t)live[m]=v;return src},
    // stop everything smoothly (~30 ms) instead of cutting: fade the level, then let it come back for the next tune
    hush(AC){if(!bus||bus.AC!==AC)return;const g=bus.lvl.gain,t=AC.currentTime;g.cancelScheduledValues(t);g.setValueAtTime(g.value,t);g.setTargetAtTime(0,t,.01);g.setValueAtTime(.6,t+.09)}
  }}
const PIANO=makePiano(),RCD=makePiano({wind:1});   // RCD: the recorder (sounds/recorder-ms.json, samples at the pitch a soprano recorder sounds — a written note + 12)
//PIANO-END

//ACCOUNT — 'החשבון שלי' (Mali 10.12 + 12.12): an e-mail + a 6-digit code, no password. Saves the game's progress, the profile,
// the general settings and 'השירים שלי' in Supabase (table account_data, one row per person, RLS: own row only), so they follow
// the person to another device. Shared by the game (gear menu) and the site's settings sheet (dev/song_pages.py copies this block
// into list.js). Session = the same supabase-js session as the hall of fame (storageKey 'ma-hatav-auth'): a player who already has
// an anonymous hall-of-fame user keeps it — the e-mail is added to that user (email_change), so the hall-of-fame row stays theirs.
// Another device: the code signs in to the existing user (type 'email'). Merge (both ways): the game's progress = the copy with more
// notes answered; profile = the higher number per stat, medals + rounds joined; settings = the newest choice per key; my songs = joined.
const ACCT=(()=>{
const URL_='https://orxehylrjaegqfxiurzd.supabase.co',KEY_='sb_publishable_-zf5H0Z4Gzu2qb8bM8q5qw_B8cmSLuo';
const BETA=/\/beta\//.test(location.pathname),GK='ma-hatav'+(BETA?'-beta':''),OK_=GK+(BETA?'-opt2':'-opt');   // the game's keys (beta and the main version keep separate progress)
const SET=['rediez-snd','rediez-col','rediez-nm','rediez-speed','rediez-metro','rediez-tr','rediez-marks','rediez-zoom','rediez-zoom-fs'];
const ON=/github\.io$|(^|\.)rediez\.co\.il$|^localhost$|^127\.0\.0\.1$/.test(location.hostname);
let C=null,ready=null,busy=false;const subs=[];
const ls={get:k=>{try{return localStorage.getItem(k)}catch(e){return null}},set:(k,v)=>{try{v==null?localStorage.removeItem(k):localStorage.setItem(k,v)}catch(e){}}};
const J=(k,d)=>{try{return JSON.parse(ls.get(k))??d}catch(e){return d}};
function lib(){return new Promise((ok,no)=>{if(window.supabase)return ok();const s=document.createElement('script');
  s.src='https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.119.0/dist/umd/supabase.js';s.onload=ok;s.onerror=no;document.head.appendChild(s)})}
async function client(){if(C)return C;await lib();C=C||window.supabase.createClient(URL_,KEY_,{auth:{persistSession:true,storageKey:'ma-hatav-auth'}});return C}
const hasSession=()=>{const s=J('ma-hatav-auth',null);return !!(s&&s.user&&s.user.email)};   // signed in with an e-mail (not only the anonymous hall-of-fame user)
// ---- what is saved: a snapshot of this device, and how two snapshots join
function snap(){const st=J('rediez-set-t',{}),set={};SET.forEach(k=>{const v=ls.get(k);if(v!==null)set[k]={v,t:st[k]||0}});
  return{v:1,game:J(GK,null),prof:J(GK+'-prof',null),opt:J(OK_,null),inst:ls.get(GK+'-inst'),set,mine:J('rediez-mine',{})}}
function mergeProf(a,b){if(!a)return b;if(!b)return a;const o={...a};
  ['rounds','best','streak','days','dayBest','perfect'].forEach(k=>o[k]=Math.max(+a[k]||0,+b[k]||0));
  o.since=Math.min(+a.since||Date.now(),+b.since||Date.now());o.got=[...new Set([...(a.got||[]),...(b.got||[])])];
  const h=new Map();[...(a.hist||[]),...(b.hist||[])].forEach(x=>h.set(x.t,x));o.hist=[...h.values()].sort((x,y)=>y.t-x.t).slice(0,30);
  const dv=d=>{const[y,m,x]=String(d||'').split('-').map(Number);return(y||0)*1e4+(m||0)*100+(x||0)},later=dv(b.day)>dv(a.day)?b:a;o.day=later.day;o.dayRun=later.dayRun;if(!o.name&&b.name)o.name=b.name;if(!o.av&&b.av)o.av=b.av;return o}
function merge(a,b){if(!b||b.v!==1)return a;const o={v:1};
  const n=g=>g&&typeof g.L==='number'?(+g.total||0):-1;o.game=n(b.game)>n(a.game)?b.game:a.game;
  o.prof=mergeProf(a.prof,b.prof);const fromB=o.game===b.game&&b.game!==a.game;o.opt=fromB?b.opt||a.opt:a.opt||b.opt;o.inst=a.inst||b.inst;
  o.set={...(b.set||{})};Object.entries(a.set||{}).forEach(([k,x])=>{if(!o.set[k]||(x.t||0)>=(o.set[k].t||0))o.set[k]=x});
  o.mine={...(b.mine||{})};Object.entries(a.mine||{}).forEach(([id,x])=>{const y=o.mine[id];o.mine[id]=!y?x:{t:Math.max(x.t||0,y.t||0),at:Math.max(x.at||0,y.at||0),...((x.l||y.l)?{l:1}:{}),...((x.p||y.p)?{p:1}:{})}});
  return o}
function apply(o){const w=(k,v)=>ls.set(k,v==null?null:JSON.stringify(v));
  if(o.game)w(GK,o.game);if(o.prof)w(GK+'-prof',o.prof);if(o.opt)w(OK_,o.opt);if(o.inst)ls.set(GK+'-inst',o.inst);
  const st=J('rediez-set-t',{});Object.entries(o.set||{}).forEach(([k,x])=>{if(SET.includes(k)){ls.set(k,x.v);st[k]=x.t||0}});w('rediez-set-t',st);w('rediez-mine',o.mine||{})}
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
// ---- pull, join, write here, push back
async function sync(why){if(!ON||busy)return;busy=true;try{const c=await client(),{data:{session}}=await c.auth.getSession();if(!session||!session.user.email)return;
  const r=await c.from('account_data').select('data,updates').eq('user_id',session.user.id).maybeSingle();if(r.error)throw r.error;
  const here=snap(),all=merge(here,r.data&&r.data.data);const changed=!same(here,all);
  if(changed)apply(all);
  if(!r.data||!same(r.data.data,all)){const u=await c.from('account_data').upsert({user_id:session.user.id,data:all,updated_at:new Date().toISOString(),...(r.data?{}:{updates:!!ACCT.wantUpdates})});if(u.error)throw u.error}
  ls.set('rediez-acct-sync',String(Date.now()));if(changed)subs.forEach(f=>{try{f(why)}catch(e){}})}
  catch(e){console.warn('account sync',e)}finally{busy=false}}
// ---- the panel ('החשבון שלי'): mounted into the game's gear menu and the site's settings sheet
const css=`.acct{text-align:right}.acct p{margin:4px 0 10px;font-size:14px;line-height:1.5;opacity:.8}.acct .row{display:flex;gap:8px;flex-wrap:wrap}
.acct input[type=email],.acct input.code{flex:1 1 180px;min-width:0;font:inherit;font-size:16px;padding:9px 12px;border-radius:12px;border:1.5px solid #1f234033;background:#fff;color:#1f2340}
.acct input.code{letter-spacing:.3em;text-align:center;direction:ltr;flex:0 1 170px}.acct input[type=email]{direction:ltr;text-align:left}
.acct button{font:inherit;font-size:15px;font-weight:600;padding:9px 16px;border-radius:999px;border:1.5px solid #1f234024;background:#fff;color:#1f2340;cursor:pointer}
.acct button.go{background:#ffc928;border-color:#ffc928}.acct button.ln{border:0;background:none;padding:6px 2px;text-decoration:underline;font-weight:500;font-size:14px}
.acct label.upd{display:flex;gap:8px;align-items:center;font-size:14px;margin-top:10px;cursor:pointer}.acct label.upd input{width:18px;height:18px;accent-color:#1f2340}
.acct .msg{min-height:1.2em;font-size:14px;margin-top:8px}.acct .msg.bad{color:#b3261e}.acct b.mail{direction:ltr;unicode-bidi:isolate}
.acct :focus-visible{outline:2px solid #2fa6d8;outline-offset:2px}`;
function mount(box){if(!box||box.dataset.acct)return;box.dataset.acct=1;if(!document.getElementById('acctCss')){const s=document.createElement('style');s.id='acctCss';s.textContent=css;document.head.appendChild(s)}
  box.classList.add('acct');let mail='',mode='';const E=t=>String(t).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
  const say=(t,bad)=>{const m=box.querySelector('.msg');if(m){m.textContent=t||'';m.classList.toggle('bad',!!bad)}};
  async function paint(){const s=J('ma-hatav-auth',null),em=s&&s.user&&s.user.email;
    if(em){let up=false;try{const c=await client(),r=await c.from('account_data').select('updates').eq('user_id',s.user.id).maybeSingle();up=!!(r.data&&r.data.updates)}catch(e){}
      const t=+ls.get('rediez-acct-sync');
      box.innerHTML=`<p>מחובר למייל <b class="mail">${E(em)}</b>. ההתקדמות במשחק, ההגדרות ו״השירים שלי״ נשמרים ועוברים לכל מכשיר שנכנסים ממנו עם אותו מייל.${t?' סונכרן לאחרונה: '+new Date(t).toLocaleString('he-IL',{day:'numeric',month:'numeric',hour:'2-digit',minute:'2-digit'})+'.':''}</p>
        <label class="upd"><input type="checkbox" class="up"${up?' checked':''}> לקבל מייל על שירים חדשים</label><div class="row" style="margin-top:10px"><button type="button" class="now">לסנכרן עכשיו</button><button type="button" class="out">התנתקות</button></div><div class="msg" role="status"></div>`;
      box.querySelector('.up').addEventListener('change',async e=>{try{const c=await client(),{error}=await c.from('account_data').update({updates:e.target.checked}).eq('user_id',s.user.id);if(error)throw error;say(e.target.checked?'נשלח לך מייל כשיעלו שירים חדשים.':'לא יישלחו מיילים על שירים חדשים.')}catch(x){e.target.checked=!e.target.checked;say('לא הצלחנו לשמור. אפשר לנסות שוב.',true)}});
      box.querySelector('.now').addEventListener('click',async()=>{say('מסנכרנים…');await sync('now');paint().then(()=>say('הכול מעודכן.'))});
      box.querySelector('.out').addEventListener('click',async()=>{try{const c=await client();await c.auth.signOut({scope:'local'})}catch(e){}ls.set('ma-hatav-auth',null);paint().then(()=>say('התנתקת. ההתקדמות נשארת גם במכשיר הזה.'))});return}
    if(mode==='code'){box.innerHTML=`<p>שלחנו קוד בן 6 ספרות אל <b class="mail">${E(mail)}</b>. כדאי לבדוק גם בתיקיית הספאם.</p>
        <div class="row"><input class="code" inputmode="numeric" autocomplete="one-time-code" maxlength="8" aria-label="הקוד מהמייל" placeholder="––––––"><button type="button" class="go">אישור</button></div>
        <div class="row" style="margin-top:6px"><button type="button" class="ln again">לשלוח קוד חדש</button><button type="button" class="ln other">מייל אחר</button></div><div class="msg" role="status"></div>`;
      const ci=box.querySelector('.code');setTimeout(()=>ci.focus(),50);
      const ok=async()=>{const tok=ci.value.replace(/\D/g,'');if(tok.length<6)return say('הקוד הוא 6 ספרות.',true);say('בודקים…');
        try{const c=await client(),r=await c.auth.verifyOtp({email:mail,token:tok,type:ACCT._new?'email_change':'email'});if(r.error)throw r.error;
          say('מצוין! מסנכרנים…');mode='';await sync('login');paint().then(()=>say('נכנסת לחשבון. מעכשיו הכול נשמר גם בחשבון.'))}
        catch(e){say(/expired|invalid/i.test(e&&e.message||'')?'הקוד לא נכון או שפג תוקפו. אפשר לבקש קוד חדש.':'לא הצלחנו לבדוק את הקוד. אפשר לנסות שוב.',true)}};
      box.querySelector('.go').addEventListener('click',ok);ci.addEventListener('keydown',e=>{if(e.key==='Enter')ok()});
      box.querySelector('.again').addEventListener('click',()=>send(true));box.querySelector('.other').addEventListener('click',()=>{mode='';paint()});return}
    box.innerHTML=`<p>רוצים להמשיך ממכשיר אחר? מכניסים מייל ומקבלים קוד, בלי סיסמה. ההתקדמות במשחק, ההגדרות ו״השירים שלי״ יישמרו בחשבון.</p>
      <div class="row"><input type="email" autocomplete="email" aria-label="כתובת מייל" placeholder="name@example.com" value="${E(mail)}"><button type="button" class="go">לשלוח קוד</button></div>
      <label class="upd"><input type="checkbox" class="up"> לקבל מייל על שירים חדשים</label><div class="msg" role="status"></div>`;
    const mi=box.querySelector('input[type=email]');box.querySelector('.go').addEventListener('click',()=>send());mi.addEventListener('keydown',e=>{if(e.key==='Enter')send()});
    box.querySelector('.up').addEventListener('change',e=>ACCT.wantUpdates=e.target.checked)}
  // the code: an existing account → a sign-in code; a new e-mail → added to this device's (anonymous) user, which keeps its hall-of-fame row
  async function send(again){if(!again){const v=(box.querySelector('input[type=email]')||{}).value||'';mail=v.trim().toLowerCase()}
    if(!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(mail))return say('נראה שחסר משהו בכתובת המייל.',true);
    if(!ON)return say('החשבון עובד רק באתר עצמו.',true);say('שולחים…');
    try{const c=await client();let r=await c.auth.signInWithOtp({email:mail,options:{shouldCreateUser:false}});ACCT._new=false;
      if(r.error&&/signup|not allowed|not found/i.test(r.error.message||'')){let {data:{session}}=await c.auth.getSession();
        if(!session){const a=await c.auth.signInAnonymously();if(a.error)throw a.error}
        r=await c.auth.updateUser({email:mail});ACCT._new=true}
      if(r.error)throw r.error;mode='code';paint()}
    catch(e){const m=(e&&e.message)||'';say(/rate|seconds|too many/i.test(m)?'נשלחו כבר כמה קודים. אפשר לנסות שוב בעוד כמה דקות.':'לא הצלחנו לשלוח את הקוד. אפשר לנסות שוב.',true);console.warn('account send',e)}}
  paint()}
// signed in: join with the saved copy when a page opens (at most every 2 minutes) and when the page is left
function auto(){if(!ON||!hasSession())return;const t=+ls.get('rediez-acct-sync')||0;if(Date.now()-t>120000)setTimeout(()=>sync('open'),1500);
  let last=JSON.stringify(snap());const push=()=>{const now=JSON.stringify(snap());if(now!==last){last=now;sync('leave')}};
  document.addEventListener('visibilitychange',()=>{if(document.hidden)push()});setInterval(push,60000)}
return{mount,sync,client,auto,signedIn:hasSession,onChange:f=>subs.push(f),wantUpdates:false,_new:false}})();
//ACCOUNT-END

let AC=null,BUFS={},inst='piano',loading={};
try{const v=localStorage.getItem('ma-hatav-beta-inst');if(INSTS.some(x=>x[0]===v))inst=v}catch(e){}
// the site's general settings (⚙ on the song pages, Mali 12.12) and the game share one sound choice: piano or recorder.
// A player who picked another instrument here (xylophone…) keeps it.
const SND_K='rediez-snd';try{const s=localStorage.getItem(SND_K);if((s==='piano'||s==='recorder')&&(inst==='piano'||inst==='recorder')&&INSTS.some(x=>x[0]===s))inst=s}catch(e){}
function ac(){try{if(!AC){AC=new(window.AudioContext||window.webkitAudioContext)();loadInst('piano');if(inst!=='piano')loadInst(inst)}if(AC.state==='suspended')AC.resume()}catch(e){}return AC}
function decodeAll(name,list){const arr=BUFS[name]=[];return Promise.all(list.map((u,k)=>new Promise(ok=>{try{const b=atob(u.includes(',')?u.split(',')[1]:u),a=new Uint8Array(b.length);
  for(let j=0;j<b.length;j++)a[j]=b.charCodeAt(j);AC.decodeAudioData(a.buffer,buf=>{arr[k]=buf;ok()},()=>ok())}catch(e){ok()}})))}
function loadInst(name){if(loading[name])return loading[name];
  if(name==='recorder')return loading[name]=fetch('../sounds/recorder-ms.json').then(r=>{if(!r.ok)throw 0;return r.json()}).then(l=>RCD.init(AC,l)).catch(()=>{delete loading[name];throw 0});
  loading[name]=name==='piano'?PIANO_P.then(l=>P2?PIANO.init(AC,l):decodeAll('piano',l)).catch(()=>{delete loading[name];throw 0}):fetch('../sounds/'+name+'.json').then(r=>{if(!r.ok)throw 0;return r.json()}).then(l=>decodeAll(name,l)).catch(()=>{delete loading[name];throw 0});
  return loading[name]}
let MASTER=null;function master(a){if(!MASTER){MASTER=a.createGain();MASTER.gain.value=OPT.mute?0:1;MASTER.connect(a.destination)}return MASTER}
function applyMute(){const b=$('muteBtn');b.classList.toggle('muted',!!OPT.mute);b.setAttribute('aria-pressed',!!OPT.mute);b.setAttribute('aria-label',OPT.mute?'צליל: כבוי':'צליל: פועל');
  if(MASTER&&AC)MASTER.gain.setTargetAtTime(OPT.mute?0:1,AC.currentTime,.05)}
function play(m,vol=.9,delay=0,dur=0){const a=ac();if(!a)return;const t=a.currentTime+delay,gn=a.createGain();gn.connect(master(a));if(MIC.live&&!OPT.mute)MIC.deaf=Math.max(MIC.deaf,t+1.25);
  if(inst==='recorder'&&RCD.ready()){const v=RCD.note(a,master(a),m+12,t,dur?Math.min(dur,2.5):.75,Math.min(1,vol));if(v)return v}   // the recorder sounds an octave above the written note; until it loads, the piano
  if(P2&&!(inst!=='piano'&&BUFS[inst]&&BUFS[inst][m-60])){const v=PIANO.note(a,master(a),m,t,1.1,Math.min(1,vol*.95));if(v)return v}   // the new piano (also for notes another instrument doesn't have)
  const b=(BUFS[inst]&&BUFS[inst][m-60])||(BUFS.piano&&BUFS.piano[m-60]);const sus=b&&BUFS[inst]&&BUFS[inst][m-60]&&SUSTAIN[inst];
  if(b){const s=a.createBufferSource();s.buffer=b;s.connect(gn);const lo=(BUFS[inst]&&b===BUFS[inst][m-60]&&LOUD[inst])||1;gn.gain.setValueAtTime(vol*lo*(sus?.8:1),t);gn.gain.setTargetAtTime(0,t+(sus?.7:1.1),sus?.15:.25);s.start(t);s.stop(t+2.4);return s}
  gn.gain.setValueAtTime(0,t);gn.gain.linearRampToValueAtTime(.25*vol,t+.02);gn.gain.exponentialRampToValueAtTime(.0008,t+1.4);
  const o=a.createOscillator();o.type='sine';o.frequency.value=440*2**((m-69)/12);o.connect(gn);o.start(t);o.stop(t+1.5);return o}

// ---------- listening (mic): the player plays a real instrument, the game hears the note name ----------
// stage 1 = "waits for you": one note at a time, no timer; only the note name counts, not the octave.
// Pitch detection is YIN, all on the device; nothing is recorded or sent anywhere.
//EAR — hears one note at a time from the mic. YIN pitch detection, all on the device; nothing is recorded or sent anywhere.
// Shared: dev/song_pages.py copies this block (//EAR … //EAR-END) into every song page, so the game and the pages hear the same way.
// o: {ac:()=>AudioContext, tr:()=>semitones from the sound to the written note, target:()=>the asked note name 0-11 or -1, note:p=>…, level:(p,r)=>…}
function makeEar(o){
  const E={live:false,deaf:0,tick:0,ht:[],hist:[],last:-1,armed:true,quiet:0,floor:.004,peak:0,lvl:0};let stream=null,an=null,buf=null,timer=0;
  const md=(a,n)=>((a%n)+n)%n;
  function yin(b,sr){const N=b.length>>1,minT=Math.floor(sr/1500),maxT=Math.min(N-1,Math.ceil(sr/70)),d=new Float32Array(maxT+1);
    let run=0;d[0]=1;for(let t=1;t<=maxT;t++){let s=0;for(let i=0;i<N;i++){const x=b[i]-b[i+t];s+=x*x}run+=s;d[t]=run?s*t/run:1}   // cumulative mean normalised difference
    let t=minT;while(t<maxT&&d[t]>=.15)t++;
    if(t>=maxT){let best=minT;for(let k=minT+1;k<maxT;k++)if(d[k]<d[best])best=k;if(d[best]>.45)return null;t=best}   // a voice is less "clean" than a piano: take the deepest dip if it's good enough
    while(t+1<maxT&&d[t+1]<d[t])t++;
    const a=d[t-1],c=d[t+1],den=a+c-2*d[t],sh=den?(a-c)/(2*den):0;return {f:sr/(t+sh),q:1-d[t]}}
  function tick(){if(!E.live)return;const a=o.ac(),b=buf,now=a.currentTime;
    if(now-E.tick<.02)return;E.tick=now;   // timers can fire in bunches (a busy or hidden page): only fresh sound counts
    an.getFloatTimeDomainData(b);
    let r=0;for(let i=0;i<b.length;i++)r+=b[i]*b[i];r=Math.sqrt(r/b.length);E.lvl=r;
    if(r<E.floor*2.5){E.floor+=(Math.max(.0015,r)-E.floor)*.05}   // learn the room's background noise while it is quiet
    const loud=r>Math.max(.006,E.floor*3);
    if(!loud){E.quiet++;E.armed=true;E.peak=0;E.hist=[];o.level(-1,r);return}
    E.quiet=0;
    // a short gap inside the last ~45ms, then the sound comes back = a new note (tonguing, a new bow stroke), even on the same pitch
    const bl=[];for(let k=0;k<8;k++){let s=0;for(let i=k*256;i<k*256+256;i++)s+=b[i]*b[i];bl.push(Math.sqrt(s/256))}
    const top=Math.max(...bl);for(let k=0;k<7;k++)if(bl[k]<top*.3&&Math.max(...bl.slice(k+1))>top*.8){E.armed=true;E.hist=[];break}
    if(E.peak&&r>E.peak*1.8&&r>E.peak+.02)E.armed=true;   // the same note played again (a new strike after it faded a little)
    E.peak=E.peak?Math.min(E.peak,r)*.6+r*.4:r;
    if(a.currentTime<E.deaf){E.hist=[];o.level(-1,r);return}
    const y=yin(b,a.sampleRate);if(!y||y.q<.55){E.hist=[];o.level(-1,r);return}
    const fm=69+12*Math.log2(y.f/440)+(o.tr()||0);   // a transposing instrument: turn the sound into the written note
    E.hist=E.hist.concat(fm).slice(-4);E.ht=E.ht.concat(now).slice(-4);
    // octave jumps don't matter (only the name counts), so compare positions within the octave
    const h=E.hist,ref=h[h.length-1],w=h.map(x=>ref+md(x-ref+6,12)-6),med=[...w].sort((x,y)=>x-y)[w.length>>1];
    let p=md(Math.round(med),12);const tg=o.target();
    if(tg>=0&&Math.abs(md(med-tg+6,12)-6)<=.75)p=tg;   // close enough to the asked note (singing a little off is fine: up to three quarters of a tone)
    o.level(p,r);
    if(h.length<4||now-E.ht[0]<.09||Math.max(...w)-Math.min(...w)>.9)return;   // wait until the pitch holds steady for ~120ms of sound (a voice wobbles a bit)
    if(p!==E.last)E.armed=true;
    if(E.armed){E.armed=false;E.last=p;E.peak=r;o.note(p)}}
  E.start=async()=>{const a=o.ac();
    stream=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:false,noiseSuppression:false,autoGainControl:false}});   // throws if not allowed
    if(a.state==='suspended')a.resume();
    const src=a.createMediaStreamSource(stream);an=a.createAnalyser();an.fftSize=2048;src.connect(an);   // not connected to the speakers
    buf=new Float32Array(an.fftSize);E.live=true;E.armed=true;E.last=-1;E.hist=[];E.floor=.004;E.deaf=a.currentTime+.3;timer=setInterval(tick,35)};
  E.stop=()=>{E.live=false;clearInterval(timer);if(stream)stream.getTracks().forEach(t=>t.stop());stream=null};
  return E}
//EAR-END
const PCN=['דו','דו♯','רה','מי♭','מי','פה','פה♯','סול','סול♯','לה','סי♭','סי'];
// the note the player is asked for right now (singing a little off is fine: up to three quarters of a tone)
const micTarget=()=>intro?pc(intro.n):st==='play'&&active.length?pc(active[0]):-1;
const MIC=makeEar({ac:()=>AC,tr:()=>OPT.tr,target:()=>micTarget(),note:p=>heard(p),level:(p,r)=>micPill(p,r)});
const snd=m=>{if(!MIC.live||!OPT.tr)return m;const s=m-OPT.tr;return s<60&&!P2?s+12:s};   // the old piano started at C4; the new one (piano2) goes down to C2   // listening with a transposing instrument: play the note as it sounds on that instrument
function heard(p){if(paused||document.hidden)return;
  if(intro){introKey(p);return}
  if(song&&on('follow')){followHeard(p);return}
  if(st==='play'&&active.length)answer(p,undefined,true)}
// follow the player through a song: the marker moves with what they play, and the page turns by itself
function followHeard(p){if(st!=='play')return;
  let c=active[0];if(!c){if(done>=song.notes.length)return;c=SV.objs[done];c.arrivedAt=c.born=now;active.push(c)}
  if(p===pc(c)){answer(p,undefined,true);return}
  const nx=SV.objs[done+1];
  if(nx&&p===pc(nx)){finish(c);c.st='';   // no mark: not right, not wrong
  nx.arrivedAt=nx.born=now;active.push(nx);answer(p,undefined,true);return}   // we missed a note (or they skipped it): catch up
  flash(p,'bad')}   // a wrong note: just show it, keep waiting
let pillT=0;
function micPill(p,r){const el=$('micPill');if(!el)return;el.style.setProperty('--lv',Math.min(1,r*12).toFixed(2));
  if(p>=0){$('micNote').textContent=PCN[p];el.classList.add('hit');clearTimeout(pillT);pillT=setTimeout(()=>{el.classList.remove('hit');$('micNote').textContent='…'},700)}}
async function micOn(){if(!ac())return;
  if(!navigator.mediaDevices||!navigator.mediaDevices.getUserMedia){showMsg('הדפדפן הזה לא מאפשר גישה למיקרופון');return}
  try{await MIC.start()}
  catch(e){showMsg(e&&e.name==='NotAllowedError'?'לא התקבל אישור למיקרופון. אפשר לאשר בהגדרות הדפדפן':'לא הצלחנו להפעיל את המיקרופון');setMic(false);return}
  setMic(true);showMsg('מקשיבים 🎤 נגנו את התו שעל המסך')}
function micOff(){MIC.stop();setMic(false)}
function setMic(v){const b=$('micBtn');if(!b)return;b.classList.toggle('on',v);b.setAttribute('aria-pressed',v);b.setAttribute('aria-label',v?'מיקרופון: מקשיבים':'מיקרופון: כבוי');
  $('micPill').classList.toggle('on',v);document.body.classList.toggle('listening',v);
  $('readyHint').innerHTML=v?'נגנו <b>דו</b> כדי להתחיל':'לחצו על <b>דו</b> כדי להתחיל';
  active.forEach(n=>{if(!n.opening&&!song)n.wait=waitT()})}
function paintInsts(){document.querySelectorAll('.insts:not(.speeds)').forEach(box=>{box.innerHTML=INSTS.map(([k,n],i)=>`<button type="button" data-inst="${k}" class="${k===inst?'on':''}" aria-pressed="${k===inst}">${n}</button>`).join('')})}
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-inst]');if(!b)return;const k=b.dataset.inst;ac();
  inst=k;try{localStorage.setItem('ma-hatav-beta-inst',k);if(k==='piano'||k==='recorder')localStorage.setItem(SND_K,k)}catch(err){}paintInsts();
  loadInst(k).then(()=>{if(inst===k)[60,64,67].forEach((m,i)=>play(m,.7,i*.12))}).catch(()=>{inst='piano';paintInsts();[60,64,67].forEach((m,i)=>play(m,.7,i*.12))})});
const fanfare=()=>[60,64,67,72].forEach((m,k)=>play(m,.7,k*.16));

// ---------- state ----------
let sinceUnlock=10,st='menu',sel=-1,L=0,total=0,startL=0,score=0,done=0,hot=0,active=[],leaving=[],old=[],parts=[],now=0,pauseUntil=0,last=null,finished=false,lastSpawnX=0;
// background learner model: per-note accuracy (EMA), attempts and speed; F = overall fluency
const key=n=>n.d+':'+n.a;
let S={},F=.4;
const stat=n=>S[key(n)]||(S[key(n)]={n:0,ok:0,m:.45,rt:1});
const ch={lane:6,fy:0,jump:null,pose:null,poseUntil:0};
const clouds=Array.from({length:6},()=>({x:Math.random(),y:.18+Math.random()*.2,s:.6+Math.random()*.8}));
const deco=Array.from({length:10},()=>({x:Math.random(),y:.2+Math.random()*.5,s:.7+Math.random(),c:Math.random()<.5?'♪':'♫'}));
const pool=()=>ITEMS.slice(0,3+L);
const TOTAL=20;

const LET={C:0,D:1,E:2,F:3,G:4,A:5,B:6};
SONGS.forEach(s=>s.notes=s.n.split(',').map(x=>{const t=x.trim().split(' '),MK=['/','||','|:',':|','[1','[2','^','tr','(',')','.','!'],br=t.includes('/'),fe=t.includes('^'),tr=t.includes('tr'),so=t.includes('('),sc=t.includes(')'),st=t.includes('.'),wd=t.includes('!'),gt=t.find(v=>v.startsWith('g:')),gm=gt&&/^([A-G])([#b]?)(\d)$/.exec(gt.slice(2)),sec=t.includes('||'),rs=t.includes('|:'),rep=t.includes(':|'),vo=t.includes('[1')?1:t.includes('[2')?2:0,[nt,b,r]=t.filter(v=>!MK.includes(v)&&!v.startsWith('g:'));const m=/^([A-G])([#b]?)(\d)$/.exec(nt);const gr=gm?{d:LET[gm[1]]+7*(+gm[3]-4),a:gm[2]==='#'?1:gm[2]==='b'?-1:0}:null;
  return {d:LET[m[1]]+7*(+m[3]-4),a:m[2]==='#'?1:m[2]==='b'?-1:0,b:+b,r:r?+r.slice(1):0,br,fe,tr,so,sc,st,wd,gr,sec,rs,rep,vo}}));   // r = rest after the note, in beats; / = breath mark after the note (end of a phrase); || = end of a part: double bar line, the next part starts a new line;
// ^ = fermata (hold) on this note (Mali 10.12, לרגו bar 15)
// g:G4 = a grace note (small, before the beat's note — Mali 11.12: in Mozart they are the whole point) · tr = trill on this note · ( = a slur starts here, ) = it ends here · . = staccato dot · ! = staccatissimo wedge (Mali 11.12, מוזיקה לילית קטנה)
// |: = a repeat starts at this note's bar, :| = repeat back after this note, [1 / [2 = this note opens the 1st / 2nd ending (Mali, 9.12)
// beam groups: eighths and sixteenths that sit inside the same beat are joined (in 6/8, 3/8, 9/8, 12/8 a beat = dotted quarter, so eighths go in threes)
let grpId=0;
SONGS.forEach(s=>{let pos=0,cur=null;const[mn,md]=s.m.split('/').map(Number),U=md===8&&mn%3===0?1.5:1;const close=()=>{if(cur&&cur.length>1){const id=++grpId,up=cur.reduce((a,n)=>a+n.d,0)/cur.length<6;cur.forEach(n=>{n.grp=id;n.up=up})}cur=null};
  s.notes.forEach(n=>{const beat=Math.floor((pos+1e-6)/U),inBeat=n.b<U&&Math.floor((pos+n.b-1e-6)/U)===beat;
    if(inBeat){if(cur&&cur.beat===beat)cur.push(n);else{close();cur=[n];cur.beat=beat}}else close();pos+=n.b;if(n.r)close();pos+=n.r});close()});
// bar lines: a note that starts a new bar gets one before it; the last note gets the closing double line
// a song may change its time signature: mc:'11:3/4,12:2/4' = from bar 11 in 3/4, from bar 12 back in 2/4 (bars counted without the pickup)
const meterQ=m=>{const[a,b]=m.split('/').map(Number);return a*4/b};
function barMap(s){if(s._bm)return s._bm;const ch={};(s.mc||'').split(',').filter(Boolean).forEach(x=>{const[b,m]=x.split(':');ch[+b]=m.trim()});
  const tot=s.notes.reduce((a,n)=>a+n.b+n.r,0),at=[],ts={};let q=s.pk||0,no=1,len=s.bar;
  while(q<tot-1e-6){if(ch[no]){len=meterQ(ch[no]);ts[q.toFixed(3)]=ch[no]}at.push(q);q+=len;no++}
  return s._bm={at,ts}}
const onBar=(s,pos)=>{if(s.mc)return pos>1e-6&&barMap(s).at.some(b=>Math.abs(b-pos)<1e-6);const r=(pos-s.pk)/s.bar;return pos>1e-6&&pos>=s.pk-1e-6&&Math.abs(r-Math.round(r))<1e-6};
SONGS.forEach(s=>{let pos=0,carry=false;s.notes.forEach((n,i)=>{n.bar=carry||onBar(s,pos);if(s.mc&&n.bar)n.ts=barMap(s).ts[pos.toFixed(3)]||null;n.rnext=carry=!!n.r&&onBar(s,pos+n.b);pos+=n.b+n.r});s.notes[s.notes.length-1].fin=true});
// play order with the repeats: s.seq = indices of s.notes in the order they are played (only for a song with :|)
SONGS.forEach(s=>{const N=s.notes;if(!N.some(n=>n.rep))return;const seq=[],done=new Set();let i=0,second=false,guard=0;
  const from=i=>{for(let j=i;j>=0;j--){if(N[j].rs)return j;if(j<i&&N[j].rep)return j+1}return 0};
  while(i<N.length&&guard++<5000){const n=N[i];
    if(n.vo===1&&second){const j=N.findIndex((m,k)=>k>i&&m.vo===2);second=false;if(j>0){i=j;continue}}
    seq.push(i);if(n.rep&&!done.has(i)){done.add(i);i=from(i);second=true;continue}if(n.rep)second=false;i++}
  s.seq=seq});
// the game plays the notes in order, so it gets the repeats written out
const playable=s=>s.seq?{...s,notes:s.seq.map((i,k)=>({...s.notes[i],rs:false,rep:false,vo:0,fin:k===s.seq.length-1}))}:s;
// key signature: ks = -1 one flat (סי♭), +1 one sharp (פה♯) … ; a note whose sharp/flat is already in it shows no sign
const KS_FLAT=[6,9,5,8,4,7,3],KS_SHARP=[10,7,11,8,5,9,6];   // staff steps on the treble staff, in the order they are written
const ksAcc=(s,d)=>{const k=s.ks||0,l=mod(d,7);return k<0&&KS_FLAT.slice(0,-k).some(x=>mod(x,7)===l)?-1:k>0&&KS_SHARP.slice(0,k).some(x=>mod(x,7)===l)?1:0};
// sa = sign to draw (0 = natural ♮); like printed music, a sign holds until the bar line, so a repeated note in the same bar gets none
const signs=s=>{let cur={};s.notes.forEach(n=>{if(n.bar)cur={};const k=n.d in cur?cur[n.d]:ksAcc(s,n.d);n.sa=n.a===k?null:n.a;cur[n.d]=n.a})};
SONGS.forEach(signs);
// another key (switch songkeys): keys:['F','G'] in songs.js, the first one is the key the song is written in.
// The tune moves by the shortest way (up to 6 semitones up or down), or as the key says: 'C+' = up, 'C-' = down; sharps/flats are spelled by the new key.
const KEY_KS={C:0,G:1,D:2,A:3,E:4,B:5,'F#':6,F:-1,Bb:-2,Eb:-3,Ab:-4,Db:-5,Gb:-6};
const keyStep=k=>LET[k[0]],keyPc=k=>mod(OFF[LET[k[0]]]+(k[1]==='#'?1:k[1]==='b'?-1:0),12);
const keyBase=k=>k.replace(/[+-]$/,'');
function transpose(s,k){const spec=(s.keys||[]).find(x=>keyBase(x)===k);if(!spec||!(k in KEY_KS)||spec===s.keys[0])return s;const k0=keyBase(s.keys[0]),dir=spec.slice(-1);
  let sh=mod(keyPc(k)-keyPc(k0)+6,12)-6;if(dir==='+'&&sh<0)sh+=12;if(dir==='-'&&sh>0)sh-=12;let ds=mod(keyStep(k)-keyStep(k0),7);if(sh<0&&ds>0)ds-=7;if(sh>=7&&ds===0)ds=7;
  const t={...s,ks:KEY_KS[k],key:k,notes:s.notes.map(n=>{const d=n.d+ds,m=midi(n)+sh;return {...n,d,a:m-midi({d,a:0})}})};
  const g={};t.notes.forEach(n=>{if(n.grp)(g[n.grp]=g[n.grp]||[]).push(n)});Object.values(g).forEach(ns=>{const up=ns.reduce((a,n)=>a+n.d,0)/ns.length<6;ns.forEach(n=>n.up=up)});
  signs(t);return t}
const accSign=a=>a<0?'♭':a>0?'♯':'♮';
let song=null,songPos=0;
const roundLen=()=>song?song.notes.length:TOTAL;
const SPD={slow:.7,mid:1,fast:1.4},spd=()=>SPD[OPT.speed]||1;   // speed chosen in the gear menu, on top of the adaptive pace
const wide=()=>1+Math.min(.35,Math.max(0,(W-700)/1200));   // on a wide screen the notes cover more ground, so they get more time
const travel=()=>(song?7.5:9-3.5*F)*wide()/spd();                      // seconds to cross; faster as fluency grows
const waitT=()=>MIC.live?Infinity:(song?5:4.6-2*F)/spd();   // listening mode: no timer, the note waits                     // thinking time once the note stops
const maxOnScreen=()=>MIC.live?1:song?(F<.6?1:2):F<.65?1:F<.85?2:3;       // more notes in a row when answers are good
const spacing=()=>gap*(6-2.5*F);
function learn(n,ok,quick){const s=stat(n);s.n++;if(ok)s.ok++;markDay();PROF.streak=ok?PROF.streak+1:0;if(PROF.streak>PROF.best)PROF.best=PROF.streak;
  const target=ok?(quick?1:.8):0;s.m+=(target-s.m)*.35;F+=((ok?(quick?1:.85):0)-F)*.18;F=Math.max(0,Math.min(1,F))}
// a new sound opens only when the current ones are solid, and never sooner than 10 answers after the last one (at most 2 per round)
function readyForNew(){const ps=pool();if(L>=MAXL||sinceUnlock<10)return false;
  const nw=stat(ps[ps.length-1]);
  if(hot>=8&&nw.ok>=3&&nw.m>=.75)return true;   // fast lane: eight quick right answers in a row, the newest sound included
  if(!ps.every(n=>stat(n).n>=4))return false;
  const avg=ps.reduce((a,n)=>a+stat(n).m,0)/ps.length;
  return avg>=.85&&nw.n>=6&&nw.m>=.8&&Math.min(...ps.map(n=>stat(n).m))>=.7}
function toNext(){const ps=pool(),avg=ps.reduce((a,n)=>a+stat(n).m,0)/ps.length;return Math.max(0,Math.min(.95,Math.max((avg-.45)/(.85-.45),hot/8)))}
// remember the child's level between rounds (this browser only)
// profile: name and email typed by the player, plus round history; answers come from the learner stats
let PROF={av:0,name:'',mail:'',since:Date.now(),rounds:0,best:0,streak:0,hist:[],day:'',days:0,dayRun:0,dayBest:0,perfect:0,got:[]};
try{Object.assign(PROF,JSON.parse(localStorage.getItem('ma-hatav-beta-prof')||'{}'))}catch(e){}
// a day counts once something was answered; the run keeps going only on consecutive days
function dayKey(d=new Date()){return d.getFullYear()+'-'+(d.getMonth()+1)+'-'+d.getDate()}
function markDay(){const k=dayKey();if(PROF.day===k)return;const y=new Date();y.setDate(y.getDate()-1);
  PROF.dayRun=PROF.day===dayKey(y)?PROF.dayRun+1:1;PROF.day=k;PROF.days++;PROF.dayBest=Math.max(PROF.dayBest,PROF.dayRun);saveProf()}
function dayRunNow(){const y=new Date();y.setDate(y.getDate()-1);return PROF.day===dayKey()||PROF.day===dayKey(y)?PROF.dayRun:0}
const TIERS=[10,20,30,50,100];
function achList(){const ps=pool(),nat=ps.filter(n=>!n.a).length,acc=ps.filter(n=>n.a).length;
  return[
   {id:'days',ic:'🔥',t:'ימים ברצף',v:PROF.dayBest,tiers:TIERS,d:n=>`שיחקת ${n} ימים ברצף`},
   {id:'rounds',ic:'🎮',t:'מתמידים',v:PROF.rounds,tiers:TIERS,d:n=>`שיחקת ${n} סבבים`},
   {id:'streak',ic:'⚡',t:'רצף תשובות נכונות',v:PROF.best,tiers:[10,25,50,100],d:n=>`${n} תשובות נכונות ברצף`},
   {id:'eight',ic:'🎵',t:'אוקטבה',v:ps.length,tiers:[8],d:()=>'פתחת 8 צלילים'},
   {id:'black',ic:'🎹',t:'קליד שחור',v:acc,tiers:[1],d:()=>'פתחת דיאז או במול ראשון'},
   {id:'two',ic:'🎼',t:'שתי אוקטבות',v:nat,tiers:[13],d:()=>'כל הלבנים בשתי אוקטבות'},
   {id:'perfect',ic:'💯',t:'מושלם',v:PROF.perfect,tiers:[1],d:()=>'20 מתוך 20 בסבב אחד'},
   {id:'all',ic:'🏆',t:'אלופת הצלילים',v:ps.length,tiers:[ITEMS.length],d:()=>'פתחת את כל הצלילים, גם השחורים'}]}
// newly earned medals (one per tier) since the last check
function achCheck(){const got=new Set(PROF.got),fresh=[];
  for(const a of achList())a.tiers.forEach(x=>{const k=a.id+x;if(a.v>=x&&!got.has(k)){got.add(k);fresh.push({...a,n:x})}});
  PROF.got=[...got];saveProf();return fresh}
function saveProf(){try{localStorage.setItem('ma-hatav-beta-prof',JSON.stringify(PROF))}catch(e){}}
if(!localStorage.getItem('ma-hatav-beta-prof'))saveProf();
function save(){try{localStorage.setItem('ma-hatav-beta',JSON.stringify({L,S,F,total}))}catch(e){}}
function restore(){try{const o=JSON.parse(localStorage.getItem('ma-hatav-beta')||'null');if(o&&typeof o.L==='number'){L=Math.min(MAXL,Math.max(0,o.L|0));S=o.S||{};total=+o.total||0;F=Math.min(.6,Math.max(.3,+o.F||.4));return true}}catch(e){}return false}

// keyboard: 7 white + 5 black keys, each by pitch class
const BLACK=[[1,0],[3,1],[6,3],[8,4],[10,5]]; // [pc, after white index]
// on a wide screen the keyboard shows two octaves (narrower keys, centred); on a phone one octave
let keyEls=[],OCTS=1,intro=null,kbHold=false;
// the keyboard grows key by key: it shows white keys from low DO up to the highest open note (black keys in between),
// and each newly opened key slides in. On a computer every key is an exact pitch; on a phone it is one octave by note name.
let EXACT=false,NW=0;
function wantWhites(){const ps=song?song.notes:pool();const top=Math.max(2,...ps.map(n=>n.d));EXACT=innerWidth>=1000;return EXACT?Math.min(top+1,14):Math.min(top+1,7)}
function slotHtml(i,enter){const k=i%7,q=Math.floor(i/7);
  let h=`<div class="slot${enter?' enter':''}"><button class="key" data-pc="${WHITE_PC[k]}" data-oct="${q}" data-i="${i}">${NAMES[k]}<small aria-hidden="true">${'CDEFGAB'[k]}${q?'':`<span class="only-desk"> · ${k+1}</span>`}</small></button>`;
  // the black key between this white key and the one below it belongs to this slot, so it arrives together with it
  if(i>0){const j=i-1,b=BLACK.find(x=>x[1]===j%7);if(b)h+=`<button class="bk" data-pc="${b[0]}" data-oct="${Math.floor(j/7)}" data-i="${j}" style="left:-31%;width:62%"></button>`}
  return h+'</div>'}
function buildKb(){if(kbHold)return;const nw=wantWhites();const ex=EXACT?1:0,kb=$('kb');if(nw===NW&&ex===+kb.dataset.exact)return;
  const grow=kbInit&&st==='play'&&nw>NW&&ex===+kb.dataset.exact,prev=NW;NW=nw;OCTS=EXACT?2:1;kb.style.setProperty('--nw',nw);kb.dataset.exact=ex;
  if(grow){let h='';for(let i=prev;i<nw;i++)h+=slotHtml(i,true);kb.insertAdjacentHTML('beforeend',h);
    kb.querySelectorAll('.slot.enter').forEach((s,n)=>{s.style.animationDelay=n*.35+'s';s.querySelectorAll('button').forEach(b=>b.style.animationDelay=n*.35+'s');
      s.lastElementChild.addEventListener('animationend',e=>{s.classList.remove('enter');s.style.animationDelay='';s.querySelectorAll('button').forEach(b=>b.style.animationDelay='')},{once:true})})}
  else{let h='';for(let i=0;i<nw;i++)h+=slotHtml(i,false);kb.innerHTML=h}
  keyEls=[...kb.querySelectorAll('[data-pc]')];
  if(kbInit){applyOpt();paintKeys();showSel()}}
let kbInit=false;
buildKb();addEventListener('resize',buildKb);
const keysOf=p=>keyEls.filter(el=>+el.dataset.pc===p);
const keyMidi=el=>60+(+el.dataset.pc)+12*(+el.dataset.oct||0);
const keyAt=m=>keyEls.find(el=>keyMidi(el)===m);
const flashEl=(el,cls)=>{if(!el)return;el.classList.add(cls);setTimeout(()=>el.classList.remove(cls),750)};
const keyOf=p=>keyEls.find(el=>+el.dataset.pc===p);   // the first (lower) key of that sound
let pend=0,pendT=0;
function setPend(v){pend=v;clearTimeout(pendT);$('kb').dataset.pend=v>0?'sharp':v<0?'flat':'';if(v)pendT=setTimeout(()=>setPend(0),3000)}
let nopeT=0;
function nope(p){keysOf(p).forEach(el=>{el.classList.remove('nope');void el.offsetWidth;el.classList.add('nope')});
  const h=$('lockHint');h.textContent=(p===1||p===3||p===6||p===8||p===10)?'הדיאזים והבמולים עוד לא נפתחו':'הצליל הזה עוד לא נפתח';h.classList.add('on');clearTimeout(nopeT);nopeT=setTimeout(()=>h.classList.remove('on'),1600)}
let msgT=0;
function showMsg(txt){const h=$('lockHint');h.textContent=txt;h.classList.add('on');clearTimeout(msgT);msgT=setTimeout(()=>h.classList.remove('on'),2400)}
function flash(p,cls){keysOf(p).forEach(el=>{el.classList.add(cls);setTimeout(()=>el.classList.remove(cls),750)})}
function showSel(){keyEls.forEach(el=>el.classList.toggle('sel',+el.dataset.pc===sel))}
function paintKeys(){const ps=song?song.notes:pool();const on=new Set(ps.map(pc)),onM=new Set(ps.map(midi));
  keyEls.forEach(el=>{const p=+el.dataset.pc;el.classList.toggle('dim',EXACT?!onM.has(keyMidi(el)):!on.has(p));   // two octaves: only the keys of open notes, in their own octave
    if(el.classList.contains('bk')){const it=ps.find(n=>n.a&&(EXACT?midi(n)===keyMidi(el):pc(n)===p));el.textContent=it?nm(it):'';el.setAttribute('aria-label',it?longName(it):'קליד שחור')}})}
$('ticks').innerHTML='<i></i>'.repeat(MAXL);
function hud(){
  buildKb();
  const ps=pool(),accs=ps.filter(n=>n.a),names=new Set(ps.filter(n=>!n.a).map(n=>mod(n.d,7))).size;
  $('lvl').innerHTML=`רמה ${L+1}<span class="lvlN"> · ${ps.length} תווים</span>`;
  if(song)$('lvl').textContent=`${song.t} · ${song.c}`;
  $('score').textContent=`תו ${Math.min(done+1,roundLen())} / ${roundLen()}`;
  $('fill').style.width=(song?done/roundLen()*100:L>=MAXL?100:Math.min(100,(L+toNext())/MAXL*100))+'%';
  paintKeys();
}
function setPose(p,sec){ch.pose=p;ch.poseUntil=now+sec}
function jumpTo(lane,h=1.1,dur=.4){ch.jump={from:ch.fy,to:feetY(lane),t0:now,dur,h};ch.lane=lane}
let toastT=0;
function toast(t,s){$('toastImg').src=SPR.idea;$('toastTxt').innerHTML=t+(s?`<small>${s}</small>`:'');$('toast').classList.add('on');clearTimeout(toastT);toastT=setTimeout(()=>$('toast').classList.remove('on'),1900)}

function pick(){
  const ps=pool(),nw=ps[ps.length-1],taken=new Set(active.map(n=>pc(n)));
  const w=ps.map(n=>{const s=stat(n);let x=(1.15-s.m)**2+.06;if(n===nw&&s.n<6)x*=1.8;if(s.n===0)x*=1.5;
    if(taken.has(pc(n))||(last&&pc(n)===pc(last)))x*=.05;return x});
  let r=Math.random()*w.reduce((a,b)=>a+b,0);for(let k=0;k<ps.length;k++){r-=w[k];if(r<=0)return ps[k]}return ps[0]}
let nextSpawnAt=0;
const songBeat=()=>Math.max(1.1,60/song.bpm*2.2)/spd();   // seconds per beat while learning: about half the real tempo
function spawn(){const n=song?song.notes[songPos++]:pick();last=n;const x=W-gap*1.4;lastSpawnX=x;
  if(song)nextSpawnAt=now+n.b*songBeat();
  active.push({d:n.d,a:n.a,b:song?n.b:0,grp:song?n.grp:0,up:n.up,bar:song?n.bar:0,fin:song?n.fin:0,x,v:(x-charX-gap*2.2)/travel(),st:'',answered:false,landed:false,arrivedAt:0,rt:0,wait:waitT(),born:now})}
// level up: wait for a quiet moment (no notes on screen), celebrate, introduce the new sound, and continue only when the child plays it
let pendingIntro=null,roundNew=[];
function unlock(quiet){sinceUnlock=0;L++;save();if(!quiet&&st==='play'){pendingIntro=pool()[pool().length-1];kbHold=true;if(!song)roundNew.push(pendingIntro)}}   // the new key waits for its moment
const ORD=['הראשון','השני','השלישי','הרביעי','החמישי'];
function whereText(n){const d=n.d;
  if(n.a)return n.a>0?`הקליד השחור שמימין ל${NAMES[mod(d,7)]}`:`הקליד השחור שמשמאל ל${NAMES[mod(d,7)]}`;
  if(d===0)return 'על קו עזר קטן, מתחת לחמשה';if(d===1)return 'מתחת לחמשה, צמוד לקו התחתון';
  if(d===11)return 'מעל החמשה, צמוד לקו העליון';if(d===12)return 'על קו עזר קטן, מעל החמשה';
  return d%2===0?`על הקו ${ORD[(d-2)/2]} מלמטה`:`ברווח ${ORD[(d-3)/2]} מלמטה`}
const introKeys=()=>{const n=intro.n,k=EXACT?keyAt(midi(n)):null;return k?[k]:keysOf(pc(n))};
function setCard(title,sub,hint,kb){$('introTitle').textContent=title;$('introSub').textContent=sub||'';if(kb&&!matchMedia('(hover:none) and (pointer:coarse)').matches)$('introSub').insertAdjacentHTML('beforeend',`<span class="introKbd">במקלדת: <span dir="ltr">${kb}</span></span>`);$('introHint').innerHTML=hint||''}
function startIntro(n){intro={n,t0:now,phase:0,out:0};kbHold=true;
  setCard(`כל הכבוד! עלית לרמה ${L+1}`,'נפתח צליל חדש');$('intro').classList.add('on');
  fanfare();confetti()}
function introStep(){if(!intro)return;const t=now-intro.t0,n=intro.n;
  if(intro.phase===0&&t>1.6){intro.phase=1;setCard('צליל חדש: '+longName(n)+(n.d>=7&&!n.a?' (גבוה)':''),whereText(n),'',n.a?`<kbd>${n.a>0?'Shift':'Alt'}</kbd>+<kbd>${mod(n.d,7)+1}</kbd>`:'')}
  if(intro.phase===1&&t>1.85){intro.phase=2;play(snd(midi(n)),.85)}
  if(intro.phase===2&&t>3.3){intro.phase=3;kbHold=false;hud()}
  if(intro.phase===3&&t>4.7){intro.phase=4;introKeys().forEach(k=>k.classList.add('startHint'));
    setCard('צליל חדש: '+longName(n),whereText(n),`לחצו על <b>${nm(n)}</b> כדי להמשיך`)}
  if(intro.out&&now-intro.out>.45){const dt=now-intro.t0;active.forEach(c=>{if(c.arrivedAt)c.arrivedAt+=dt;c.born+=dt});pauseUntil=now+.6;intro=null}}
function introKey(p,o){const n=intro.n,el=o==null?null:keyEls.find(e=>+e.dataset.pc===p&&(+e.dataset.oct||0)===o);
  const right=el&&EXACT?keyMidi(el)===midi(n):p===pc(n);
  if(intro.phase<4||!right||intro.out){if(!MIC.live)play(el?keyMidi(el):60+p,.6);return}
  play(snd(midi(n)),.9);introKeys().forEach(k=>{k.classList.remove('startHint');flashEl(k,'ok')});learn(n,true,true);
  intro.out=now;$('intro').classList.remove('on')}
function confetti(){for(let i=0;i<44;i++){const a=-Math.PI/2+(Math.random()-.5)*2.4,v=gap*(4+Math.random()*6);
  parts.push({x:W/2,y:H*.42,vx:Math.cos(a)*v,vy:Math.sin(a)*v,life:1.6,r:gap*(.09+Math.random()*.12),c:NOTE_COL[i%7]})}}
function drawIntro(){if(!intro)return;const t=now-intro.t0,n=intro.n,ease2=p=>p<.5?2*p*p:1-(-2*p+2)**2/2;
  const veil=Math.min(1,t/.45)*(intro.out?Math.max(0,1-(now-intro.out)/.45):1);g.save();g.globalAlpha=.62*veil;g.fillStyle=P.s2;g.fillRect(0,0,W,H-kbh);g.restore();
  const appear=ease2(Math.min(1,Math.max(0,(t-1.6)/.6))),fly=ease2(Math.min(1,Math.max(0,(t-2.7)/.75)));
  if(appear<=0||fly>=1)return;
  const cx=W*.5,cy=yOf(n.d),ty=H-kbh*.55,y=cy+(ty-cy)*fly-Math.sin(Math.PI*fly)*gap*2,sc=(.6+.4*appear)*(1-.5*fly)*1.6;
  g.save();g.globalAlpha=appear*(1-fly*.6);g.translate(cx,y);g.scale(sc,sc);g.translate(-cx,-y);drawNote({d:n.d,a:n.a,b:1},cx,'',1,0);g.restore()}
function finish(c){active.shift();c.answered=true;c.rt=now;sel=-1;showSel();leaving.push(c);done++;total++}
// o = the octave of the key pressed on screen (undefined for computer-keyboard shortcuts, which go by the note name)
function answer(p,o,byMic){
  if(intro){introKey(p,o);return}
  const pressed=o==null?null:keyEls.find(el=>+el.dataset.pc===p&&(+el.dataset.oct||0)===o);
  if(!byMic&&(pressed?pressed.classList.contains('dim'):keysOf(p).every(el=>el.classList.contains('dim')))){if(pressed){pressed.classList.remove('nope');void pressed.offsetWidth;pressed.classList.add('nope')}nope(p);return}
  if(st!=='play'||!active.length)return;const c=active[0];
  const pm=pressed?keyMidi(pressed):60+p,right=pressed&&EXACT?pm===midi(c):p===pc(c);
  const target=EXACT?keyAt(midi(c)):null,okFlash=()=>target?flashEl(target,'ok'):flash(pc(c),'ok');
  if(firstWait){if(!right){if(!byMic)play(pm,.6);else flash(p,'bad');return}firstWait=false;$('readyHint').classList.remove('on');pauseUntil=now+.6}   // before the start, other keys only sound
  finish(c);
  const quick=!c.arrivedAt||now-c.arrivedAt<c.wait*.35;sinceUnlock++;
  if(song){if(right){SV.run++;if(SV.run>=4){SV.run=0;if(SV.stars<5){SV.stars++;SV.starT=now;SV.starUp=1}}}else{SV.run=0;if(SV.stars>0){SV.stars--;SV.starT=now;SV.starUp=0}}}
  if(right){c.st='yes';score++;hot=quick?hot+1:0;learn(c,true,quick);if(!byMic)play(midi(c));okFlash();jumpTo(c.d);
    if(!song&&done<roundLen()-3&&readyForNew()){hot=0;unlock()}
    if(!song&&!pendingIntro&&!active.length&&done<roundLen())spawn()}
  else{c.st='no';hot=0;learn(c,false);if(!byMic)play(pm,.7);pressed?flashEl(pressed,'bad'):flash(p,'bad');setTimeout(okFlash,450);play(snd(midi(c)),.85,.55);setPose('sad',1.6);pauseUntil=Math.max(pauseUntil,now+1.2)}
  save();hud();
}
function miss(){const c=active[0];finish(c);c.st='no';hot=0;learn(c,false);play(midi(c),.85);const tk=EXACT?keyAt(midi(c)):null;tk?flashEl(tk,'ok'):flash(pc(c),'ok');setPose('confused',1.6);pauseUntil=Math.max(pauseUntil,now+1.2);save();hud()}
function burst(x,y){for(let i=0;i<18;i++){const a=Math.random()*Math.PI*2,v=gap*(2+Math.random()*4);parts.push({x,y,vx:Math.cos(a)*v,vy:Math.sin(a)*v-gap*3,life:1,r:gap*(.08+Math.random()*.1)})}}

// ---------- hall of fame (Supabase) ----------
// fill these two after creating the Supabase project; while empty, the hall of fame stays hidden
const SB_URL='https://orxehylrjaegqfxiurzd.supabase.co',SB_KEY='sb_publishable_-zf5H0Z4Gzu2qb8bM8q5qw_B8cmSLuo';
// the hall of fame runs on the real site (GitHub Pages); inside Claude's preview the database is unreachable
const IS_BETA=/\/beta\//.test(location.pathname),HOF_ON=SB_URL.startsWith('https://')&&SB_KEY.length>20&&/github\.io$|(^|\.)rediez\.co\.il$|^localhost$|^$/.test(location.hostname);
const AVATARS=['🎵','🎹','🎻','🎺','🥁','🎸','🎷','🦄','🐱','🚀'];
const BAD=['זונה','שרמוטה','מניאק','חרא','זין','כוס','fuck','shit','bitch','dick','sex'];
let sb=null,me=null,myAvatar=AVATARS[0];
async function client(){if(sb)return sb;sb=await ACCT.client();return sb}   // one session for the hall of fame and 'החשבון שלי'
async function myRow(){const c=await client();const {data:{session}}=await c.auth.getSession();if(!session)return null;
  const {data}=await c.from('hall_of_fame').select('*').eq('user_id',session.user.id).maybeSingle();return data}
async function pushScore(nick,av){const c=await client();let {data:{session}}=await c.auth.getSession();
  if(!session){const r=await c.auth.signInAnonymously();if(r.error)throw r.error;session=r.data.session}
  const row={user_id:session.user.id,level:L+1,practiced:total};if(nick){row.nickname=nick;row.avatar=av}
  const q=nick?c.from('hall_of_fame').upsert(row):c.from('hall_of_fame').update({level:row.level,practiced:row.practiced}).eq('user_id',row.user_id);
  const {error}=await q;if(error)throw error;me=session.user.id}
function rowHtml(r,i){const li=document.createElement('li');if(r.user_id===me)li.className='me';
  [['rk',i+1],['av',r.avatar],['nm',r.nickname],['lv',`רמה ${r.level} · ${r.practiced} תווים`]].forEach(([c,v])=>{const s=document.createElement('span');s.className=c;s.textContent=v;li.appendChild(s)});return li}
async function fetchBoard(){const c=await client();
  const {data,error}=await c.from('hall_of_fame').select('user_id,nickname,avatar,level,practiced').order('level',{ascending:false}).order('practiced',{ascending:false}).limit(50);
  if(error)throw error;return data}
function fillList(ol,data){ol.innerHTML='';data.slice(0,10).forEach((r,i)=>ol.appendChild(rowHtml(r,i)));const mi=data.findIndex(r=>r.user_id===me);if(mi>=10)ol.appendChild(rowHtml(data[mi],mi));return mi}
const rankTxt=mi=>!me?'':mi<0?'המקום שלך: מעבר ל־50':`המקום שלך: ${mi+1}`;
async function showBoard(listId,hintId){try{const data=await fetchBoard();const mi=fillList($(listId),data);$(hintId).textContent=mi>=10||mi<0?rankTxt(mi):''}
  catch(e){$(listId).innerHTML='';$(hintId).textContent='לא הצלחנו לטעון את הטבלה כרגע.'}}
let podAll=false,podData=[];
function renderPodium(){const ol=$('podList');ol.innerHTML='';const n=podAll?10:3;podData.slice(0,n).forEach((r,i)=>ol.appendChild(rowHtml(r,i)));
  const mi=podData.findIndex(r=>r.user_id===me);if(mi>=n)ol.appendChild(rowHtml(podData[mi],mi));
  $('podMe').textContent=mi>=n||mi<0?rankTxt(mi):'';$('podBtn').hidden=podData.length<=3;$('podBtn').textContent=podAll?'רק 3 הראשונים':'לכל הטבלה';$('podBtn').setAttribute('aria-expanded',podAll)}
async function showPodium(){try{const r=await myRow();if(r)me=r.user_id;podData=await fetchBoard();
  if(!podData.length){$('podList').innerHTML='';$('podMe').textContent='עוד אין אף אחד בהיכל התהילה. מסיימים סבב ונרשמים ראשונים!';$('podBtn').hidden=true}else renderPodium();
  $('podium').hidden=false}catch(e){$('podium').hidden=true}}
// the board sheet: full list, your place, and joining
async function openBoard(){if(!HOF_ON){$('lbList').innerHTML='';$('lbMe').textContent='היכל התהילה פעיל באתר עצמו.';return}
  $('lbMe').textContent='טוענים…';try{const r=await myRow();if(r)me=r.user_id;const data=await fetchBoard();const mi=fillList($('lbList'),data);
  $('lbMe').textContent=!data.length?'עוד אין אף אחד בהיכל התהילה. מסיימים סבב ונרשמים ראשונים!':rankTxt(mi);
  const join=!r&&!IS_BETA;$('lbJoin').hidden=!join;$('hofForm').hidden=!join;if(join&&PROF.name&&!$('nick').value)$('nick').value=PROF.name.trim();
  if(!r&&IS_BETA)$('lbMe').textContent+=' (בבטא אפשר רק לצפות.)'}catch(e){$('lbList').innerHTML='';$('lbMe').textContent='לא הצלחנו לטעון את הטבלה כרגע.'}}
// after a round: one line with your place (and how far you climbed)
async function hofAfterRound(){$('rankLine').hidden=true;if(!HOF_ON)return;
  try{const r=await myRow();if(!r){$('rankLine').innerHTML='<button class="linkBtn" id="rankJoin">להצטרף להיכל התהילה</button>';$('rankLine').hidden=false;
      $('rankJoin').onclick=e=>{e.stopPropagation();openPop('lbPop','lbBtn');openBoard()};return}
    me=r.user_id;if(!IS_BETA)await pushScore();const data=await fetchBoard(),mi=data.findIndex(x=>x.user_id===me);if(mi<0)return;
    const prev=PROF.rank,up=prev?prev-(mi+1):0;PROF.rank=mi+1;saveProf();
    $('rankLine').textContent=`🏆 המקום שלך בהיכל התהילה: ${mi+1}`+(up>0?` · עלית ${up===1?'מקום':up+' מקומות'}!`:'');$('rankLine').hidden=false}
  catch(e){}}
if(HOF_ON){
  $('lbJoin').appendChild($('hofForm'));
  $('podBtn').addEventListener('click',()=>{podAll=!podAll;renderPodium()});
  $('avs').innerHTML=AVATARS.map((a,i)=>`<button type="button" role="radio" aria-checked="${i===0}" class="${i===0?'on':''}">${a}</button>`).join('');
  [...$('avs').children].forEach((b,i)=>b.addEventListener('click',()=>{myAvatar=AVATARS[i];[...$('avs').children].forEach((x,j)=>{x.classList.toggle('on',j===i);x.setAttribute('aria-checked',j===i)})}));
  $('joinBtn').addEventListener('click',()=>{$('hofJoin').hidden=true;$('hofForm').hidden=false;if(PROF.name&&!$('nick').value)$('nick').value=PROF.name.trim();$('nick').focus()});
  $('hofForm').addEventListener('submit',async e=>{e.preventDefault();const n=$('nick').value.trim().replace(/\s+/g,' ');
    if(n.length<2){$('hofErr').textContent='כינוי של 2 אותיות לפחות';return}
    if(BAD.some(w=>n.toLowerCase().includes(w))){$('hofErr').textContent='בואו נבחר כינוי אחר';return}
    $('hofErr').textContent='שומרים…';
    try{await pushScore(n,myAvatar);$('hofErr').textContent='';await openBoard();hofAfterRound()}
    catch(err){$('hofErr').textContent='לא הצלחנו לשמור. נסו שוב בעוד רגע.'}});
}
// end of round: a level and a practice count, nothing that grades the child
function endRound(){st='end';try{endRoundBody()}catch(e){showErr(e)}$('end').classList.remove('hide')}
function showErr(e){try{const m=(e&&(e.message||e.reason&&e.reason.message||e.reason))||String(e);let b=$('errNote');
  if(!b){b=document.createElement('div');b.id='errNote';b.className='errNote';document.body.appendChild(b)}b.textContent='תקלה: '+m;b.hidden=false;setTimeout(()=>b.hidden=true,12000)}catch(_){}}
addEventListener('error',e=>showErr(e.error||e.message));addEventListener('unhandledrejection',e=>showErr(e.reason));
function endRoundBody(){pendingIntro=null;kbHold=false;if(!song&&readyForNew()){hot=0;unlock(true);roundNew.push(pool()[pool().length-1])}hud();save();PROF.rounds++;if(done>=20&&score>=done)PROF.perfect++;PROF.hist.unshift({t:Date.now(),ok:score,n:done,L:L+1});PROF.hist=PROF.hist.slice(0,8);saveProf();const fresh=achCheck();$('songEndBtns').hidden=true;const lv=L+1,up=L-startL;

  const nw=roundNew.filter((n,k,a)=>a.indexOf(n)===k),pct=done?score/done:0;
  const sc20=done?score*20/done:0;$('endImg').src=RESDIR+(sc20>=16?'res-win':sc20>=8?'res-good':'res-sad')+'.webp';
  $('endTitle').textContent='סיכום הסבב';
  $('stars').innerHTML=`<div class="sumRow">
    <div class="sum"><b>${score}<small> / ${done}</small></b><span>✅ נכונים</span></div>
    <div class="sum${up>0?' up':''}"><b>${lv}${up>0?`<em>+${up}</em>`:''}</b><span>⭐ רמה</span></div>
    <div class="sum"><b>${pool().length}</b><span>🎵 צלילים</span></div></div>`+
    (nw.length?`<div class="sumNew"><span>${nw.length>1?'צלילים חדשים נפתחו':'צליל חדש נפתח'}:</span>${nw.map(n=>`<button class="noteChip" data-m="${midi(n)}" style="--c:${NOTE_COL[mod(n.d,7)]}">♪ ${longName(n)}</button>`).join('')}</div>`:'');
  $('endTxt').textContent=pct>=.95?'סבב מושלם כמעט! ממשיכים ככה.':pct>=.8?'יפה מאוד! עוד קצת והצליל הבא נפתח.':pct>=.6?'בכיוון הנכון. עוד סבב יחזק את הצלילים.':'הצלילים עוד מתחממים. עוד סבב ויהיה קל יותר.';
  if(fresh.length)$('endTxt').insertAdjacentHTML('beforeend','<br><span class="achNew">'+fresh.map(a=>`${a.ic} הישג חדש: ${a.d(a.n)}`).join('<br>')+'</span>');
  fanfare();$('end').classList.remove('hide');setTimeout(()=>$('againBtn').focus(),300);hofAfterRound()}
function start(){ac();firstWait=false;roundNew=[];$('readyHint').classList.remove('on');song=null;startL=L;score=0;done=0;hot=0;F=Math.min(F,.5);active=[];leaving=[];old=[];last=null;pauseUntil=now+.9;ch.jump=null;sel=-1;showSel();st='play';
  $('start').classList.add('hide');$('end').classList.add('hide');hud()}

// ---------- songs ----------
// ---------- song reading view (beta) ----------
// in a song the music stands still, like a page: a small staff, two lines at a time, and a marker on the note to read now
let SV={lay:null,key:'',scroll:0,objs:[]},PL=null;
function songLayout(s,wsp){   // wsp = width in staff spaces; positions come back in spaces from the left of each line
  const bars=[];s.notes.forEach((n,i)=>{if(n.bar||!bars.length)bars.push([]);bars[bars.length-1].push(i)});
  const nw=i=>3.1+1.5*Math.sqrt(Math.min(s.notes[i].b,4))+(s.notes[i].r?2.6:0),bw=b=>b.reduce((a,i)=>a+nw(i),0)+1.2;
  const ksw=on('songks')?Math.abs(s.ks||0)*1.1:0,m=1.2,head0=8.8+ksw,head=5.6+ksw,room0=wsp-2*m-head0,avg=bars.reduce((a,b)=>a+bw(b),0)/bars.length;
  const per=Math.max(1,Math.min(4,Math.floor(room0/(avg*.62)))),lines=Math.ceil(bars.length/per),sys=[];let at=0,carry=null;   // carry = a rest that opens the next bar
  const cuts=[];let g0=0;bars.forEach((b,j)=>{if(s.notes[b[b.length-1]].sec&&!s.notes[b[b.length-1]].sec2||j===bars.length-1){cuts.push([g0,j+1]);g0=j+1}});   // a part (|| in songs.js) ends a line
  const plan=[];cuts.forEach(([a,z])=>{const nb=z-a,nl=Math.ceil(nb/per);for(let l=0;l<nl;l++)plan.push(Math.floor(nb/nl)+(l<nb%nl?1:0))});
  for(let l=0;l<plan.length;l++){const n=plan[l],bs=bars.slice(at,at+n);at+=n;
    const h=l?head:head0,room=wsp-2*m-h,need=bs.reduce((a,b)=>a+bw(b),0)+(carry?2.6:0)-(s.notes[bs[bs.length-1].slice(-1)[0]].rnext?2.6:0),k=Math.min(1.7,room/need);
    let x=m+h;const notes=[],lines2=[],rests=[],secs=[];
    bs.forEach(b=>{x+=.6*k;if(carry){const r=2.6*k;rests.push({rx:x+r*.45,r:carry.r});x+=r;carry=null}
      b.forEach(i=>{const n=s.notes[i],w=(nw(i)-(n.rnext?2.6:0))*k,r=n.r&&!n.rnext?2.6*k:0;notes.push({i,x:x+(w-r)*.32,rx:r?x+w-r*.55:0,ex:x+w});if(n.rnext)carry=n;x+=w});x+=.6*k;lines2.push(x);if(s.notes[b[b.length-1]].sec)secs.push(x)});
    sys.push({notes,bars:lines2,rests,secs,end:x,first:l===0,fin:at>=bars.length})}
  const where=[];sys.forEach((y,si)=>y.notes.forEach(p=>where[p.i]={si,x:p.x}));
  return {sys,where,m}}
function songGeo(){   // staff size and the two line positions on screen
  const tb=(document.querySelector('.top')||{}).offsetHeight||60,top=tb+12,kt=$('kb').getBoundingClientRect().top||H-kbh,A=kt-12;
  const sg=Math.max(9,Math.min(gap*.72,(A-top)/27,W/40)),hh=sg*3.2,blk=12*sg,V=Math.max(2,Math.min(3,Math.floor((A-top-hh)/(blk+sg)))),gapY=Math.max(sg*.6,(A-top-hh-V*blk)/(V+1));
  return {sg,V,y0:top+hh+gapY+4.2*sg,blk:blk+gapY,top,A,hh}}   // V = how many lines fit (3 on a tall phone)   // ys = top line of each staff
function songCur(){return Math.min(done,song.notes.length-1)}
function songBeginView(){hearing=false;setHear(false);SV.stars=5;SV.run=0;SV.starT=-9;SV.starUp=0;SV.objs=song.notes.map((n,i)=>({...n,i,st:'',answered:false,wait:1e9,arrivedAt:0,x:0,v:0,born:0,rt:0}));SV.key='';SV.scroll=0}
function songStep(){   // the next note waits under the marker until it is answered
  if(!active.length&&done<song.notes.length&&now>=pauseUntil){const c=SV.objs[done];c.arrivedAt=now;c.born=now;active.push(c)}}
function playIdx(){if(!PL||PL.s!==song)return -1;const t=performance.now()/1000-PL.t0;if(t<0)return -1;
  let k=-1;for(let i=0;i<PL.at.length;i++)if(PL.at[i]<=t)k=i;return t>PL.end?-1:k}
function drawSongSheet(dt){
  const s=song,{sg,V,y0:Y0,blk,top,A,hh}=songGeo(),key=W+'x'+sg+s.t;
  g.save();g.fillStyle='rgba(255,255,255,.72)';const px=sg*.4,pw=W-sg*.8;g.beginPath();g.roundRect?g.roundRect(px,top,pw,A-top,sg*1.2):g.rect(px,top,pw,A-top);g.fill();g.restore();   // a light page behind the music
  if(SV.key!==key){SV.lay=songLayout(s,W/sg);SV.key=key}
  const lay=SV.lay,pk=playIdx(),cur=pk>=0?pk:songCur(),cs=lay.where[cur].si,target=Math.max(0,Math.min(cs,lay.sys.length-V));
  SV.scroll+=(target-SV.scroll)*Math.min(1,(dt||.016)*7);if(Math.abs(target-SV.scroll)<.002)SV.scroll=target;
  const ink=P.ink,line=P.line;
  // the song's name in the middle, who wrote the tune under it (like the top of printed music)
  const narrow=W<700,tx=narrow?W-sg*1.6:W/2;   // on a phone the name sits on the right and the stars move to the left
  g.save();g.fillStyle=P.ink;g.textAlign=narrow?'right':'center';g.textBaseline='alphabetic';g.font=`800 ${Math.max(15,sg*1.5)}px Rubik,system-ui,sans-serif`;g.fillText(s.t,tx,top+sg*1.9);
  g.globalAlpha=.65;g.font=`500 ${Math.max(11,sg*.85)}px Rubik,system-ui,sans-serif`;g.fillText(s.c,tx,top+sg*3.05);g.restore();
  // the print button sits in the page's top left corner (stars move past it on a phone)
  const showPB=st==='play'||st==='end';if(SPB.hidden===showPB){if(!SPB.innerHTML)SPB.innerHTML=printSvg+'<span>הדפסה</span>';if(!SHB.innerHTML)setHear(hearing);SPB.hidden=SHB.hidden=!showPB}
  const pbx=Math.round(sg*1.6)+'px',pby=Math.round(top+sg*.35)+'px';if(SPB.style.left!==pbx||SPB.style.top!==pby){SPB.style.left=pbx;SPB.style.top=pby;SHB.style.top=pby}
  const hbx=Math.round(sg*1.6+SPB.offsetWidth+4)+'px';if(SHB.style.left!==hbx)SHB.style.left=hbx;
  const pbw=SPB.offsetWidth+SHB.offsetWidth+4;   // 0 when the button isn't shown (main version)
  // stars, top corner of the page: gold = still yours; the one that changed pops
  {const r=Math.max(9,sg*.95),gapS=r*2.35,cx0=narrow?sg*1.6+pbw+r*1.6+4*gapS:W-sg*1.6-r,cy=top+r+sg*.7;
    for(let i=0;i<5;i++){const x=cx0-i*gapS,on=i<SV.stars,ch=(SV.starUp?i===SV.stars-1:i===SV.stars)&&now-SV.starT<.6,k=ch?1+.45*Math.sin((now-SV.starT)/.6*Math.PI):1;
      g.save();g.translate(x,cy);g.scale(k,k);g.beginPath();for(let j=0;j<10;j++){const a=-Math.PI/2+j*Math.PI/5,rr=j%2?r*.45:r;g.lineTo(Math.cos(a)*rr,Math.sin(a)*rr)}g.closePath();
      g.fillStyle=on?'#ffc928':'rgba(31,35,64,.12)';g.fill();if(on){g.lineWidth=Math.max(1,r*.12);g.strokeStyle='#e0a800';g.stroke()}g.restore()}
    if(SV.run>0&&SV.stars<5){g.fillStyle='rgba(31,35,64,.45)';for(let i=0;i<4;i++){g.beginPath();g.arc(narrow?cx0+r*1.6+i*r*.55:cx0-4*gapS-r*1.6-i*r*.55,cy,r*.17,0,7);g.globalAlpha=i<SV.run?1:.35;g.fill()}g.globalAlpha=1}}
  lay.sys.forEach((sy,si)=>{
    const off=si-SV.scroll;if(off<-.99||off>V-.01)return;
    const a=off<0?1+off:off>V-1?V-off:1,y0=Y0+off*blk,yb=y0+4*sg,yD=d=>yb-(d-2)*sg/2,X=u=>u*sg;
    g.save();g.globalAlpha=Math.max(0,a);
    // staff, clef, time signature, bar lines
    g.strokeStyle=line;g.lineWidth=Math.max(1.2,sg*.08);
    for(let q=0;q<5;q++){g.beginPath();g.moveTo(X(lay.m),y0+q*sg);g.lineTo(X(sy.end),y0+q*sg);g.stroke()}
    g.fillStyle=line;g.save();g.translate(X(lay.m)+sg*.45,yD(4));g.scale(sg/161,-sg/161);g.translate(-120,-190);g.fill(CLEF);g.restore();
    if(si>0){const bn=1+lay.sys.slice(0,si).reduce((c,x)=>c+x.bars.length,0);g.save();g.fillStyle=ink;g.globalAlpha*=.8;g.textAlign='left';g.textBaseline='alphabetic';g.font=`italic ${Math.max(10,sg*1.05)}px 'Times New Roman',Georgia,serif`;g.fillText(bn,X(lay.m),y0-sg*.75);g.restore()}   // bar number above the clef, like printed music
    const ksw=on('songks')?Math.abs(s.ks||0)*1.1:0;   // in the game the key signature is still being decided (switch songks)
    const glyph=(k,x,y)=>{const G=MG[k];G.P=G.P||new Path2D(G.p);g.save();g.translate(x,y);g.scale(sg/250,-sg/250);g.fill(G.P);g.restore()};   // a Bravura glyph, origin at x,y
    if(s.ks&&on('songks')){g.fillStyle=ink;(s.ks<0?KS_FLAT:KS_SHARP).slice(0,Math.abs(s.ks)).forEach((d,i)=>glyph(s.ks<0?'flat':'sharp',X(lay.m)+sg*(3.3+i*1.1),yD(d)))}
    if(sy.first&&s.m){const k=sg/250,cx=X(lay.m)+sg*(4.6+ksw),num=(t,y)=>{const ds=[...t];let x=cx-ds.reduce((c,d)=>c+MG['t'+d].w*k,0)/2;   // time signature in the printed-music font (Bravura), like the sheet
      ds.forEach(d=>{const G=MG['t'+d];G.P=G.P||new Path2D(G.p);g.save();g.translate(x,y);g.scale(k,-k);g.fill(G.P);g.restore();x+=G.w*k})};g.fillStyle=line;num(s.m.split('/')[0],yD(8));num(s.m.split('/')[1],yD(4))}
    const lw=Math.max(1.5,sg*.1);
    sy.bars.forEach((bx,k)=>{if(sy.fin&&k===sy.bars.length-1){g.fillRect(X(bx)-sg*.55,y0,lw,4*sg);g.fillRect(X(bx)-sg*.2,y0,lw*2.8,4*sg)}else g.fillRect(X(bx)-lw/2,y0,lw,4*sg)});
    (sy.secs||[]).forEach(bx=>g.fillRect(X(bx)-sg*.45-lw/2,y0,lw,4*sg));   // end of a part: thin double bar line
    sy.notes.filter(p=>s.notes[p.i].br).forEach(p=>{g.save();g.fillStyle=ink;g.textAlign='center';g.textBaseline='alphabetic';g.font=`700 ${sg*2.4}px Georgia,serif`;g.fillText(',',X(p.ex)-sg*.7,y0-sg*.7);g.restore()});   // breath mark
    sy.notes.filter(p=>s.notes[p.i].fe).forEach(p=>{const fx=X(p.x),fy=Math.min(y0-sg*.9,yD(s.notes[p.i].d)-sg*(s.notes[p.i].b>=4?1.4:3.6)),r=sg*.9;g.save();g.fillStyle=ink;g.beginPath();g.ellipse(fx,fy,r,r,0,Math.PI,0);g.ellipse(fx,fy,r*.84,r*.7,0,0,Math.PI,true);g.fill();g.beginPath();g.arc(fx,fy-sg*.2,sg*.17,0,7);g.fill();g.restore()});   // fermata
    sy.notes.filter(p=>s.notes[p.i].tr).forEach(p=>{g.save();g.fillStyle=ink;g.textAlign='center';g.font=`italic 700 ${sg*1.5}px Georgia,serif`;g.fillText('tr',X(p.x),Math.min(y0-sg*.7,yD(s.notes[p.i].d)-sg*4.2));g.restore()});   // trill
    // marker on the note to read (or the note now sounding)
    const mark=sy.notes.find(p=>p.i===cur);
    if(mark&&st==='play'||mark&&pk>=0){const mx=X(mark.x),pul=pk>=0?0:Math.sin(now*4)*.5+.5;
      g.fillStyle=pk>=0?'rgba(47,166,216,.2)':`rgba(255,201,40,${.28+.12*pul})`;
      const rr=sg*.9,x1=mx-sg*1.5,w1=sg*3,t1=y0-sg*2.6,h1=4*sg+sg*5.6;g.beginPath();g.roundRect?g.roundRect(x1,t1,w1,h1,rr):g.rect(x1,t1,w1,h1);g.fill();
      g.fillStyle=pk>=0?'#2fa6d8':'#f2b705';g.beginPath();g.moveTo(mx-sg*.6,t1-sg*.1);g.lineTo(mx+sg*.6,t1-sg*.1);g.lineTo(mx,t1+sg*.75);g.closePath();g.fill()}
    [...sy.notes.filter(p=>p.rx).map(p=>({rx:p.rx,r:s.notes[p.i].r})),...(sy.rests||[])].forEach(p=>{const n=p,x=X(p.rx),c=y0+2*sg;g.save();g.strokeStyle=ink;g.fillStyle=ink;g.lineCap='round';g.lineJoin='round';
      if(n.r>=1){g.lineWidth=Math.max(2,sg*.26);g.beginPath();g.moveTo(x-sg*.25,c-sg*1.5);g.lineTo(x+sg*.35,c-sg*.75);g.lineTo(x-sg*.25,c);g.lineTo(x+sg*.35,c+sg*.7);g.stroke();
        g.lineWidth=Math.max(1.6,sg*.2);g.beginPath();g.moveTo(x+sg*.35,c+sg*.7);g.quadraticCurveTo(x-sg*.6,c+sg*.55,x+sg*.05,c+sg*1.45);g.stroke()}
      else{g.beginPath();g.arc(x-sg*.2,c-sg*.4,sg*.25,0,7);g.fill();g.lineWidth=Math.max(1.4,sg*.13);g.beginPath();g.moveTo(x-sg*.2,c-sg*.2);g.quadraticCurveTo(x+sg*.2,c-sg*.1,x+sg*.4,c-sg*.6);g.lineTo(x-sg*.1,c+sg*1);g.stroke()}
      g.restore()});
    // notes
    const groups={};
    sy.notes.forEach(p=>{const n=s.notes[p.i],o=SV.objs[p.i]||{},x=X(p.x),y=yD(n.d),b=n.b,base=b>=4?4:b>=2?2:b>=1?1:b>=.5?.5:.25,dot=Math.abs(b-base*1.5)<.01;
      o.x=x;o.sy=y;
      g.strokeStyle=line;g.lineWidth=Math.max(1.2,sg*.08);
      for(let d=0;d>=n.d;d-=2){g.beginPath();g.moveTo(x-sg,yD(d));g.lineTo(x+sg,yD(d));g.stroke()}
      for(let d=12;d<=n.d;d+=2){g.beginPath();g.moveTo(x-sg,yD(d));g.lineTo(x+sg,yD(d));g.stroke()}
      const res=o.st,col=OPT.color?(n.a?ink:NOTE_COL[mod(n.d,7)]):res==='yes'?'#2fa86a':res==='no'?'#e8453c':ink;
      const sh=res==='no'&&now-o.rt<.45?Math.sin(now*55)*sg*.12:0,hx=x+sh;
      g.fillStyle=col;g.strokeStyle=col;g.beginPath();
      if(base>=2){g.lineWidth=Math.max(2,sg*.24);g.ellipse(hx,y,sg*.56,sg*.36,-.35,0,7);g.stroke()}else{g.ellipse(hx,y,sg*.64,sg*.45,-.35,0,7);g.fill()}
      if(res&&OPT.color){g.save();g.lineWidth=Math.max(2,sg*.16);g.strokeStyle=res==='yes'?'#2fa86a':'#e8453c';g.beginPath();g.ellipse(hx,y,sg*1.05,sg*.82,-.35,0,7);g.stroke();g.restore()}
      if(dot){g.beginPath();g.arc(hx+sg,y-(n.d%2?0:sg/2),sg*.17,0,7);g.fill()}
      const sa=on('songks')?n.sa:n.a?n.a:null;
      if(sa!=null){const ak=sa<0?'flat':sa>0?'sharp':'natural';g.fillStyle=ink;glyph(ak,hx-sg*.85-MG[ak].w*sg/250,y)}
      if(res){g.fillStyle=res==='yes'?'#2fa86a':'#e8453c';g.font=`800 ${Math.max(10,sg*.95)}px Rubik,system-ui,sans-serif`;g.textAlign='center';g.textBaseline='top';g.fillText(nm(n),x,yb+sg*2.35)}
      if(base>=4)return;
      if(n.grp){(groups[n.grp]=groups[n.grp]||[]).push({x:hx,y,base,up:n.up,col});return}
      const up=n.d<6,sx=up?hx+sg*.58:hx-sg*.58,ey=up?y-sg*3.4:y+sg*3.4;g.lineWidth=Math.max(1.4,sg*.11);g.strokeStyle=col;
      g.beginPath();g.moveTo(sx,y);g.lineTo(sx,ey);g.stroke();
      const fl=base===.5?1:base===.25?2:0,dr=up?1:-1;g.lineWidth=Math.max(1.6,sg*.18);g.lineCap='round';
      for(let f=0;f<fl;f++){const fy=ey+dr*f*sg*.6;g.beginPath();g.moveTo(sx,fy);g.bezierCurveTo(sx+sg*.1,fy+dr*sg*.45,sx+sg*.95,fy+dr*sg*.7,sx+sg*.55,fy+dr*sg*1.5);g.stroke()}g.lineCap='butt'});
    Object.values(groups).forEach(gr=>{const up=gr[0].up,by=up?Math.min(...gr.map(p=>p.y))-sg*3.2:Math.max(...gr.map(p=>p.y))+sg*3.2,th=sg*.42;
      const sx=gr.map(p=>up?p.x+sg*.58:p.x-sg*.58);g.strokeStyle=ink;g.fillStyle=ink;g.lineWidth=Math.max(1.4,sg*.11);
      gr.forEach((p,i)=>{g.strokeStyle=p.col;g.beginPath();g.moveTo(sx[i],p.y);g.lineTo(sx[i],by);g.stroke()});
      const bm=(a2,b2,o2)=>{const yy=by+(up?1:-1)*o2;g.fillRect(Math.min(a2,b2)-1,up?yy:yy-th,Math.abs(b2-a2)+2,th)};
      if(gr.length===1&&gr[0].base<1){const fl=gr[0].base===.5?1:2,dr=up?1:-1,ey=by;g.strokeStyle=gr[0].col;g.lineWidth=Math.max(1.6,sg*.18);g.lineCap='round';
        for(let f=0;f<fl;f++){const fy=ey+dr*f*sg*.6;g.beginPath();g.moveTo(sx[0],fy);g.bezierCurveTo(sx[0]+sg*.1,fy+dr*sg*.45,sx[0]+sg*.95,fy+dr*sg*.7,sx[0]+sg*.55,fy+dr*sg*1.5);g.stroke()}g.lineCap='butt'}
      if(gr.length>1)bm(sx[0],sx[sx.length-1],0);for(let i=0;i<gr.length-1;i++)if(gr[i].base<.5&&gr[i+1].base<.5)bm(sx[i],sx[i+1],th*1.6);
      if(gr.length>1)gr.forEach((p,i)=>{if(p.base<.5&&!(gr[i-1]&&gr[i-1].base<.5)&&!(gr[i+1]&&gr[i+1].base<.5)){const st=sg*.9;bm(sx[i],i?sx[i]-st:sx[i]+st,th*1.6)}})});
    g.restore()});
}

let songSrc=[],previewT=0,previewing=-1;
function stopSong(){PL=null;songSrc.forEach(s=>{try{s.stop()}catch(e){}});songSrc=[];clearTimeout(previewT);previewing=-1}
const FEX=b=>Math.min(b*.5,2);   // fermata: hold half as long again (at most 2 beats more)
function playSong(s){stopSong();const beat=60/s.bpm;let t0=.15;PL={s,t0:performance.now()/1000+.15,at:[],end:0};(s.seq?s.seq.map(i=>s.notes[i]):s.notes).forEach(n=>{PL.at.push(t0-.15);const src=play(midi(n),.85,t0,(n.b+n.r)*beat*.95);if(src)songSrc.push(src);t0+=(n.b+n.r+(n.fe?FEX(n.b):0))*beat});PL.end=t0-.15;return t0}
// a song is open when every note's line/space is open and its sharp/flat (by sound) is open too
function openWith(lv,n){const ps=ITEMS.slice(0,3+lv);return ps.some(p=>!p.a&&p.d===n.d)&&(!n.a||ps.some(p=>p.a&&pc(p)===pc(n)))}
SONGS.forEach(s=>{s.need=MAXL+1;for(let lv=0;lv<=MAXL;lv++)if(s.notes.every(n=>openWith(lv,n))){s.need=lv;break}});
SONGS.sort((a,b)=>a.need-b.need);
// a link from a song's own web page (?song=maoz-tzur) opens the songs list on that song, playable even before its level
function shCut(s,nb=s.sh){let no=s.pk?0:1;for(let i=1;i<s.notes.length;i++)if(s.notes[i].bar&&++no>nb)return i;return s.notes.length}
SONGS.forEach(s=>{if(s.sh&&!s.seq)[s.sh,s.sm].filter(Boolean).forEach(nb=>{const c=shCut(s,nb);if(c<s.notes.length){s.notes[c-1].sec=true;if(nb===s.sm)s.notes[c-1].sec2=true}})});   // sec2 = the middle cut: a thin double line, the line goes on   // sm:10 = a middle version (Mali 11.12, מוזיקה לילית קטנה: קצר · בינוני · מלא)   // in the full version a thin double line marks where the short one ends (Mali)
const LINKED=on('songlink')?SONGS.findIndex(s=>s.id===new URLSearchParams(location.search).get('song')):-1;
// inside a song's web page (?song=…&embed=1) the start button plays that song right away
const EMBED=LINKED>=0&&new URLSearchParams(location.search).has('embed');
if(LINKED>=0&&on('songkeys')){const k=new URLSearchParams(location.search).get('key');if(k)SONGS[LINKED]=transpose(SONGS[LINKED],k)}
// short + full version (switch versions, Mali 9.12): sh:8 in songs.js = the short version is the first 8 bars (the pickup isn't counted); the song page starts on the short one
function gameSong(s){return s.gmax?shorten(s,true):s}   // gmax:1 = the game plays up to the middle version, never the full one (Mali 11.12, מוזיקה לילית קטנה)
function shorten(s,mid){const o=shorten0(s,mid);return mid&&s.smp&&o!==s?simplify(o):o}   // smp:1 = the middle version is simplified
function shorten0(s,mid){if(!s.sh)return s;const cut=shCut(s,mid&&s.sm?s.sm:s.sh);   // a song with repeats (minuet, Mali 11.12): the short = its first bars, once — no repeat signs, no seq
  const o={...s,notes:s.notes.slice(0,cut).map((n,i,a)=>{const m=s.seq?{...n,rep:false,rs:false,vo:0}:n;return i===a.length-1?{...m,fin:true,br:false,sec:false,sec2:false,sc:true}:m}),short:mid&&s.sm?'m':true};delete o.seq;return o}
if(LINKED>=0&&on('versions')&&['short','mid'].includes(new URLSearchParams(location.search).get('v')))SONGS[LINKED]=shorten(SONGS[LINKED],new URLSearchParams(location.search).get('v')==='mid')
// the song pages generator (dev/song_pages.py) reads the songs and draws their sheets through this
function simplify(s){const o=[];s.notes.forEach(n=>{if(!n.gr){o.push({...n,wd:false});return}const {gr,...m}=n;o.push({...m,d:gr.d,a:gr.a,b:.25,r:0,so:n.so,sc:false,st:false,tr:false,fe:false,wd:false,sec:false,sec2:false,fin:false,br:false,rep:false});o.push({...m,b:n.b-.25,bar:false,ts:null,so:false,wd:false})});const r={...s,notes:o};signs(r);return r}
window.tavli={songs:SONGS,sheet:(s,per,W,tab,nn)=>sheetSVG(s,per,W,tab,nn),transpose:(s,k)=>transpose(s,k),shorten:(s,m)=>shorten(s,m)};
const SPB=$('sheetPrint'),SHB=$('sheetHear');
const setHear=on=>{SHB.innerHTML=on?'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" aria-hidden="true"><rect x="5" y="5" width="14" height="14" rx="2.5" fill="currentColor"/></svg><span>עצירה</span>':'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 15v-3a8 8 0 0 1 16 0v3"/><rect x="3" y="14" width="4.5" height="7" rx="1.5" fill="currentColor"/><rect x="16.5" y="14" width="4.5" height="7" rx="1.5" fill="currentColor"/></svg><span>האזנה</span>';SHB.setAttribute('aria-label',on?'לעצור את השיר':'להאזין לשיר')};
const printSvg='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 9V3h12v6"/><path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/><rect x="6" y="14" width="12" height="8" rx="1"/></svg>';
const lockSvg='<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2"><rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/></svg>';
const playSvg='<svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor"><path d="M8 5v14l11-7z"/></svg>',stopSvg='<svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor"><rect x="6" y="6" width="12" height="12" rx="2"/></svg>';
function renderSongs(){$('songList').innerHTML=SONGS.map((s,i)=>{const open=L>=s.need||i===LINKED;
  if(s.game===0&&i!==LINKED)return '';   // game:0 = not in the game's song list (it may still have a page on the site: site:0 / site:1)
  return `<li class="${open?'':'locked'}${i===LINKED?' linked':''}"><button type="button" class="hear" data-hear="${i}" aria-label="להאזין ל${s.t}">${previewing===i?stopSvg:playSvg}</button>`+
  `<button type="button" class="pick" data-song="${i}" ${open?'':'disabled'}><span>${s.t}<small>${s.c}</small></span>${open?'':`<em>${lockSvg} רמה ${s.need+1}</em>`}</button></li>`}).join('')}
// ---------- printable sheet (beta) ----------
// draws the whole song as printed music (SVG) on a branded A4 page in a new tab, ready to print or save as PDF
const CLEF_D=`M434 2Q464 -103 464 -170Q464 -223 427.0 -257.0Q390 -291 337 -291Q287 -291 250.0 -261.5Q213 -232 213 -190Q213 -160 233.5 -133.5Q254 -107 283.5 -107.0Q313 -107 331.5 -128.5Q350 -150 350 -178Q350 -240 280 -240Q298 -268 338 -268Q353 -268 368.5 -263.5Q384 -259 401.0 -248.0Q418 -237 428.5 -213.5Q439 -190 439 -157Q439 -136 411 -6Q389 -12 356 -12Q259 -12 189.5 60.0Q120 132 120 232Q120 267 131.5 303.0Q143 339 157.5 366.5Q172 394 200.5 428.5Q229 463 248.5 483.5Q268 504 303 539Q280 621 280 689Q280 779 313.0 839.5Q346 900 379 900Q389 900 401.5 887.0Q414 874 426.0 851.0Q438 828 446.5 790.5Q455 753 455 710Q455 551 342 447L368 329Q384 332 397 332Q458 332 500.0 282.5Q542 233 542 162Q542 44 434 2ZM426 746Q426 801 394 801Q358 801 333.0 748.0Q308 695 308 630Q308 588 321 557Q359 580 392.5 639.5Q426 699 426 746ZM498 128Q498 183 466.0 216.0Q434 249 383 249L428 23Q498 52 498 128ZM407 17 361 247Q334 241 311.5 214.0Q289 187 289 158Q289 143 295.0 128.5Q301 114 309.5 104.0Q318 94 327.0 86.0Q336 78 342.0 74.5Q348 71 348 71L340 66Q307 75 277.5 106.0Q248 137 248 184Q248 231 277.5 270.5Q307 310 343 323L325 430Q168 299 168 177Q168 104 223.0 55.0Q278 6 348 6Q365 6 407 17Z`;
// printed sheet: engraved like the old rediez.co.il pages (Bravura music font, as outlines), note heads keep their colours
const MG={"gClef":{"p":"M376 415C374 427 376 428 382 434C490 535 572 662 572 815C572 902 548 988 507 1048C492 1070 466 1098 455 1098C441 1098 410 1072 390 1050C316 968 292 843 292 739C292 681 299 616 306 575C308 563 309 561 297 551C153 432 0 289 0 87C0 -87 119 -252 364 -252C387 -252 413 -250 433 -246C444 -244 446 -243 448 -255C460 -322 475 -409 475 -456C475 -604 375 -622 316 -622C262 -622 236 -606 236 -593C236 -586 245 -583 268 -576C299 -567 335 -540 335 -482C335 -427 300 -380 239 -380C172 -380 132 -433 132 -495C132 -560 171 -658 322 -658C389 -658 519 -628 519 -458C519 -401 501 -306 490 -244C488 -232 489 -233 503 -227C604 -187 671 -102 671 11C671 139 577 252 430 252C404 252 404 252 401 270ZM470 943C503 943 530 916 530 861C530 750 435 660 356 591C349 585 345 586 343 599C339 625 337 659 337 691C337 847 409 943 470 943ZM361 262C364 243 364 244 346 238C258 208 201 129 201 44C201 -46 248 -110 316 -133C324 -136 336 -139 343 -139C351 -139 355 -134 355 -128C355 -121 347 -118 340 -115C298 -97 268 -54 268 -8C268 49 307 92 368 109C384 113 386 112 388 101L438 -197C440 -208 439 -208 424 -211C408 -214 388 -216 368 -216C193 -216 80 -119 80 20C80 79 90 158 173 252C233 319 279 356 326 394C336 402 338 401 340 390ZM430 103C428 115 429 118 441 117C522 110 589 42 589 -46C589 -109 551 -160 495 -188C483 -194 481 -194 479 -182Z","w":671,"b":[0,-658,671,1098]},"nhBlack":{"p":"M97 -125C186 -125 295 -43 295 42C295 93 255 125 198 125C88 125 0 44 0 -42C0 -94 43 -125 97 -125Z","w":295,"b":[0,-125,295,125]},"nhHalf":{"p":"M97 -125C262 -125 295 9 295 42C295 93 254 125 196 125C47 125 0 10 0 -42C0 -95 42 -125 97 -125ZM75 -87C54 -87 42 -76 35 -64C32 -58 29 -51 29 -44C29 5 174 84 221 84C240 84 251 75 258 63C261 57 264 51 264 44C264 1 123 -87 75 -87Z","w":295,"b":[0,-125,295,125]},"nhWhole":{"p":"M216 125C83 125 0 70 0 2C0 -65 57 -125 206 -125C370 -125 422 -68 422 2C422 73 309 125 216 125ZM111 63C122 98 159 103 190 103C259 103 314 29 314 -31C314 -62 301 -90 268 -98C258 -101 247 -102 237 -102C201 -102 164 -78 143 -50C123 -27 108 7 108 39C108 47 109 55 111 63Z","w":422,"b":[0,-125,422,125]},"flat":{"p":"M12 -170C15 -174 18 -175 21 -175C24 -175 27 -173 27 -173C57 -156 81 -129 106 -112C195 -50 226 11 226 57C226 114 182 150 136 153C119 153 95 145 81 136C75 131 64 122 59 122C57 122 56 122 54 123C47 126 43 133 43 140C44 162 50 402 50 422C50 433 41 439 31 439C17 439 1 429 0 411C0 411 4 -160 12 -170ZM47 -81C47 -81 44 -21 44 19C44 35 45 47 46 51C53 71 93 100 116 100C145 100 157 67 157 42C157 -12 111 -66 68 -93C64 -95 61 -96 58 -96C49 -96 47 -86 47 -81Z","w":226,"b":[0,-175,226,439]},"natural":{"p":"M141 181C139 181 138 180 137 180C137 180 73 157 47 157C41 157 37 158 37 162V329C37 336 31 341 25 341H12C5 341 0 336 0 329V-186C0 -192 3 -195 9 -195L11 -194C12 -194 14 -194 15 -193C29 -187 85 -163 114 -163C124 -163 131 -166 131 -174V-323C131 -330 136 -335 143 -335H156C162 -335 168 -330 168 -323V179C168 184 164 187 160 187C159 187 157 187 156 186ZM37 39C37 53 98 79 122 79C128 79 131 78 131 74V-29C131 -47 74 -70 49 -70C42 -70 37 -68 37 -64Z","w":168,"b":[0,-335,168,341]},"sharp":{"p":"M237 118C244 121 249 129 249 135V206C249 211 246 214 242 214C240 214 239 214 237 213C237 213 217 205 212 204C205 204 198 209 198 217V339C198 345 192 350 184 350C174 350 168 345 168 339V209C167 199 164 186 155 180C143 173 109 159 92 155C83 155 80 167 80 175V295C80 301 73 306 66 306C56 306 50 301 50 295V160C50 146 44 136 38 133C32 130 12 122 12 122C5 120 0 112 0 106V35C0 29 3 26 9 26L11 27C12 27 27 33 35 37L36 38C44 38 50 28 50 20V-79C50 -90 45 -99 39 -102C33 -104 12 -113 12 -113C5 -115 0 -123 0 -129V-200C0 -206 3 -209 9 -209L11 -208C12 -208 26 -202 35 -199C36 -198 37 -198 38 -198C45 -198 50 -209 50 -214V-337C50 -343 56 -348 63 -348C73 -348 80 -343 80 -337V-198C80 -185 85 -178 90 -176L151 -151C151 -151 152 -151 152 -151L154 -150C163 -150 168 -162 168 -168V-293C168 -299 174 -304 181 -304C192 -304 198 -299 198 -293V-151C198 -143 202 -131 209 -128C216 -125 237 -117 237 -117C244 -114 249 -106 249 -100V-29C249 -24 246 -21 242 -21C240 -21 239 -21 237 -22L211 -32C205 -32 198 -26 198 -14V79C198 86 203 105 211 108ZM168 -45C162 -65 115 -85 92 -85C86 -85 81 -83 80 -80C78 -76 77 -54 77 -30C77 1 78 36 80 44C82 61 128 82 153 82C160 82 166 80 168 76C170 71 172 46 172 19C172 -8 170 -36 168 -45Z","w":249,"b":[0,-348,249,350]},"restHalf":{"p":"M282 24V116C282 131 270 142 256 142H26C11 142 0 131 0 116V24C0 10 11 -2 26 -2H256C270 -2 282 10 282 24Z","w":283,"b":[0,-2,282,142]},"restQuarter":{"p":"M78 -38C94 -58 108 -77 121 -98C123 -102 127 -110 127 -112C127 -113 127 -115 126 -116C124 -120 120 -121 115 -121C111 -121 103 -119 99 -118C98 -118 96 -118 95 -118L87 -115C35 -115 1 -162 1 -211C1 -261 44 -310 117 -366C125 -372 135 -375 143 -375C150 -375 157 -373 158 -369C159 -366 160 -364 160 -362C160 -353 152 -345 144 -338C131 -338 120 -311 118 -302C115 -294 114 -285 114 -276C114 -235 135 -203 177 -203C206 -203 239 -214 256 -220L257 -221C261 -222 263 -222 265 -222C268 -222 270 -221 270 -218C270 -206 244 -173 233 -161C195 -115 164 -78 164 -22C164 -21 164 -20 164 -19L165 -12C165 -11 165 -10 165 -9C169 49 205 97 231 138C234 143 235 148 235 153C235 163 231 172 231 172C231 172 83 348 66 365C61 370 54 373 48 373C38 373 28 366 28 352C28 347 29 342 32 336C36 325 93 274 93 202C93 165 78 122 33 75C23 65 19 54 19 46C19 32 29 22 29 22Z","w":270,"b":[1,-375,270,373]},"rest8":{"p":"M134 107C134 144 104 174 67 174C30 174 0 144 0 107C0 86 12 68 27 56C43 45 62 39 81 39C95 39 109 42 120 46C134 50 143 54 156 61C158 62 160 62 161 62C165 62 166 58 166 53C166 50 166 46 165 42C162 27 90 -172 72 -238C72 -250 95 -251 101 -251C112 -251 126 -249 136 -241C139 -239 237 112 237 112C241 130 246 146 247 151C247 161 237 166 235 167C233 167 230 167 224 163C217 157 167 97 134 97Z","w":250,"b":[0,-251,247,174]},"flag8Up":{"p":"M238 -790C238 -790 264 -695 264 -617C264 -492 212 -374 149 -274C98 -195 56 -109 40 -13C37 3 29 9 19 9C8 9 0 6 0 -6V-245C66 -257 161 -393 197 -478C212 -512 221 -569 221 -628C221 -673 214 -720 197 -765C195 -771 194 -776 194 -780C194 -796 204 -805 210 -809C216 -813 233 -807 238 -790Z","w":264,"b":[0,-810,264,9]},"flag8Down":{"p":"M240 760C254 718 261 668 261 623C261 564 236 480 221 446C184 362 134 281 0 236V1C0 -9 8 -14 16 -14C25 -14 38 -8 40 8C57 103 131 190 182 269C245 368 306 487 306 612C306 690 286 761 278 793C275 804 269 808 262 808C247 808 230 789 240 760Z","w":306,"b":[0,-14,306,808]},"flag16Up":{"p":"M272 -796C276 -791 279 -734 279 -686V-664C279 -622 268 -581 250 -544C250 -541 249 -539 249 -535C249 -533 249 -531 250 -528C253 -522 275 -462 275 -401C275 -388 274 -377 272 -365C262 -297 236 -269 164 -191C110 -133 54 -117 37 -11C35 0 23 2 17 2C11 2 0 -1 0 -8V-396H5C67 -398 138 -400 207 -540C230 -588 239 -637 239 -689C239 -718 236 -748 231 -778C230 -782 230 -784 230 -787C230 -800 238 -813 252 -813C259 -813 266 -809 272 -796ZM209 -459C193 -434 176 -414 155 -390C108 -336 62 -312 41 -230C40 -229 40 -228 40 -227C40 -223 46 -217 54 -217H62C123 -217 177 -273 210 -322C228 -348 237 -379 237 -411C237 -418 237 -424 236 -431C234 -439 234 -449 229 -457C228 -460 221 -463 216 -463C213 -463 211 -462 209 -459Z","w":279,"b":[0,-813,279,2]},"flag16Down":{"p":"M240 786C255 702 255 611 217 533C148 393 67 390 5 388H0V1C0 -4 7 -9 17 -9C24 -9 35 -7 37 4C61 158 258 201 282 358C284 369 285 381 285 394C285 455 263 515 260 521C259 523 259 525 259 528C259 532 260 534 260 537C296 612 297 710 281 790C276 813 269 812 257 812C245 811 237 803 240 786ZM226 456C231 456 238 453 239 449C244 442 244 432 246 424C247 417 247 410 247 404C247 371 238 341 220 315C187 266 123 210 62 210H54C46 210 40 215 40 220C40 221 40 222 41 223C62 305 118 328 165 383C186 406 203 426 219 452C221 455 223 456 226 456Z","w":292,"b":[0,-9,291,812]},"dot":{"p":"M100 0C100 28 78 50 50 50C22 50 0 28 0 0C0 -28 22 -50 50 -50C78 -50 100 -28 100 0Z","w":100,"b":[0,-50,100,50]},"t0":{"p":"M450 0C450 139 354 251 235 251C116 251 20 139 20 0C20 -138 116 -250 235 -250C354 -250 450 -138 450 0ZM235 220C276 220 310 125 310 7C310 -110 276 -205 235 -205C193 -205 160 -110 160 7C160 125 193 220 235 220Z","w":470,"b":[20,-250,450,251]},"t1":{"p":"M24 13C24 13 20 7 20 0C20 -5 23 -11 31 -14C35 -15 39 -16 40 -16C50 -16 54 -7 54 -7C54 -7 97 62 108 81C112 88 116 91 118 91C122 91 124 83 124 77V-181C124 -204 101 -219 80 -219C73 -219 63 -222 63 -234C63 -245 72 -250 85 -250H298C314 -250 314 -234 314 -234C314 -234 314 -219 299 -219C285 -219 267 -201 267 -184V228C267 244 261 250 247 251C233 251 208 247 195 247C176 247 158 248 143 250C141 250 139 251 138 251C128 251 124 241 120 232Z","w":334,"b":[20,-250,314,251]},"t2":{"p":"M421 -91C421 -79 416 -77 409 -77C401 -77 398 -81 396 -88L395 -89C385 -114 377 -133 356 -133C351 -133 346 -132 339 -130C326 -125 319 -124 309 -119C289 -111 242 -95 201 -95C188 -95 175 -97 164 -101C186 -65 271 -35 293 -29C363 -10 426 19 426 102C426 208 322 254 229 254C159 254 97 248 48 191C31 170 20 145 20 118C20 104 23 90 29 75C44 44 75 20 111 20C172 20 181 83 181 108C181 168 112 171 112 191C114 205 132 229 191 229C280 229 281 162 281 133C281 42 206 -27 134 -71C79 -106 40 -155 23 -220L22 -223C22 -236 33 -257 48 -257C70 -257 82 -196 141 -196C181 -196 196 -250 285 -250C328 -250 405 -246 421 -91Z","w":446,"b":[20,-257,426,254]},"t3":{"p":"M213 248C212 248 211 248 209 248L202 249C201 249 199 249 198 249C112 249 26 192 26 139C26 106 45 62 107 58H112C156 58 178 90 178 123V131C175 168 150 170 145 172C140 174 125 172 125 186V190C127 207 158 215 167 215C252 215 260 162 260 138V131C260 57 201 28 138 25C128 24 114 19 114 8C114 -4 131 -4 139 -4C254 -4 263 -82 263 -95C263 -201 209 -213 187 -213C183 -213 179 -212 178 -212C170 -211 151 -211 150 -196V-191C150 -169 172 -154 173 -125C173 -83 144 -53 101 -53C97 -53 94 -53 90 -54C73 -57 54 -67 42 -80C25 -95 20 -119 20 -141C22 -219 93 -249 191 -251H200C299 -251 401 -200 401 -112V-105C399 -76 392 -57 373 -35C367 -27 359 -20 349 -14L328 -2L295 7C290 8 287 8 285 12C284 14 284 15 284 17C284 21 285 25 288 26C299 29 310 30 319 35C359 54 380 80 380 126C380 218 255 245 213 248Z","w":421,"b":[20,-251,401,249]},"t4":{"p":"M362 -74V140C362 148 361 157 350 157C341 157 336 155 330 148L235 33C231 28 226 22 226 10V-74H91C171 -6 331 221 334 233L335 236C335 245 328 251 320 251C311 251 270 249 252 249C234 249 189 251 181 251C172 251 158 248 158 232C158 108 60 -31 30 -73L24 -81C24 -81 24 -82 24 -82L23 -83C21 -88 20 -92 20 -95C20 -105 28 -112 40 -112H226V-175C226 -202 204 -210 186 -210C170 -210 163 -219 163 -229C163 -239 167 -250 182 -250H395C405 -250 415 -243 415 -229C415 -215 403 -209 393 -209C383 -209 362 -203 362 -171V-112H435C445 -112 450 -105 450 -93C450 -81 446 -74 435 -74Z","w":470,"b":[20,-250,450,251]},"t5":{"p":"M76 59C76 59 80 115 81 124C82 132 87 137 96 137H100C110 135 157 128 198 128C337 128 342 208 342 224C342 237 339 245 328 245C315 245 237 236 205 236C173 236 87 244 70 246C52 246 47 237 46 229L35 7V5C35 -8 45 -10 55 -10C65 -10 66 -1 77 10C87 20 111 43 145 43C179 43 248 24 248 -87C248 -197 189 -211 163 -211C155 -211 147 -211 140 -208C135 -205 129 -201 128 -194C128 -187 135 -183 140 -180C163 -166 178 -141 178 -113C178 -69 143 -35 100 -35C46 -35 24 -74 21 -109C20 -115 20 -121 20 -127C20 -210 74 -251 197 -251C317 -251 383 -177 383 -87C383 4 309 78 218 78C160 78 117 68 85 49C83 48 81 48 80 48C76 48 76 52 76 55Z","w":403,"b":[20,-251,383,246]},"t6":{"p":"M305 83C347 83 385 116 385 159C385 163 385 166 384 170C374 234 296 251 242 251C166 250 95 213 59 145C37 103 20 50 20 3V-1C21 -47 29 -99 51 -139C92 -213 141 -249 225 -249C270 -249 320 -242 356 -213C391 -185 414 -140 414 -95C414 -17 340 50 263 50C231 50 198 38 172 15C170 13 168 13 166 13C160 13 157 21 157 37C160 222 219 227 240 227C260 227 273 222 273 212C273 198 254 186 248 174C243 165 241 155 241 145C241 130 246 115 256 104C263 91 292 83 305 83ZM222 2C254 2 281 -48 281 -110C281 -172 254 -222 222 -222C190 -222 164 -172 164 -110C164 -48 190 2 222 2Z","w":434,"b":[20,-249,414,251]},"t7":{"p":"M421 204C421 231 421 244 404 244C403 244 387 240 383 233C376 221 362 164 337 164C312 164 265 249 182 249C124 249 109 226 95 213C81 200 75 196 68 195C60 195 47 209 42 219C40 223 35 226 30 226C25 226 20 223 20 214V49C20 49 21 33 31 33C39 33 42 42 46 53C56 78 69 136 114 136C154 136 202 61 260 61C288 61 302 76 310 82C313 84 317 86 319 86C323 86 325 83 326 77C326 49 249 -7 189 -78C151 -122 120 -180 120 -219C120 -240 120 -250 139 -250C157 -250 179 -241 204 -241C229 -241 276 -250 286 -250C296 -250 302 -242 302 -213C302 -46 421 97 421 200Z","w":441,"b":[20,-250,421,249]},"t8":{"p":"M334 36C370 59 394 92 394 142C394 244 247 259 220 259C104 259 25 206 25 122C25 53 64 16 112 -11C60 -36 20 -69 20 -132C20 -219 110 -259 209 -259C309 -259 416 -216 416 -81C416 -21 381 12 334 36ZM282 59C202 87 117 104 117 167C117 209 174 230 218 230C250 230 335 214 335 144C335 104 315 78 282 59ZM205 -226C138 -226 77 -192 77 -127C77 -87 112 -50 156 -33C229 -65 303 -86 303 -152C303 -192 272 -226 205 -226Z","w":436,"b":[20,-259,416,259]},"t9":{"p":"M129 -81C87 -81 49 -114 49 -157C49 -161 49 -164 50 -168C60 -232 138 -249 192 -249C268 -248 339 -211 375 -143C397 -101 414 -48 414 -1V3C413 49 405 101 383 141C342 215 293 251 209 251C164 251 114 244 78 215C43 187 20 142 20 97C20 19 94 -48 171 -48C203 -48 236 -36 262 -13C264 -11 266 -11 268 -11C274 -11 277 -19 277 -35C274 -220 215 -225 194 -225C174 -225 161 -220 161 -210C161 -196 180 -184 186 -172C191 -163 193 -153 193 -143C193 -128 188 -113 178 -102C171 -89 142 -81 129 -81ZM212 0C180 0 153 50 153 112C153 174 180 224 212 224C244 224 270 174 270 112C270 50 244 0 212 0Z","w":434,"b":[20,-249,414,251]}};   // Bravura (SIL OFL) glyphs: p = outline in font units (1 staff space = 250), w = advance width
function sheetSVG(s,per=4,W=520,tab=false,nn=false){   // nn = laid out for note names OFF: lines keep `per` bars even when the names wouldn't fit (Mali 9.12, phone, לרגו)
    // per = bars on a line (4 like a songbook; 2 for a phone screen), W = line width, tab = guitar tab under the music
  per=Math.min(per,s.per||per);   // a crowded song may ask for fewer bars a line (songs.js per:2, e.g. הנרות הללו)
  const TSW=24,AW=9,DA=8,isDot=n=>[4,2,1,.5,.25].some(v=>Math.abs(n.b-v*1.5)<.01),S=10,L0=8,top=34,sysH=tab?190:118,TS=9,ty0=top+4*S+44,K=S/250,INK='#1f2340';           // S = space between staff lines
  const bars=[];s.notes.forEach(n=>{if(n.bar||!bars.length)bars.push([]);bars[bars.length-1].push(n)});
  {let v=0,l1=0,left=0;bars.forEach(b=>{if(b.some(n=>n.vo===1)){v=1;l1=0}else if(b.some(n=>n.vo===2)){v=2;left=l1}   // 1st / 2nd ending: which bars each covers
    if(v<=0)return;b.vol=v;b.vfirst=b.some(n=>n.vo===v);
    if(v===1){l1++;if(b[b.length-1].rep){b.vend=true;v=0}}else if(--left<=0){b.vend=true;v=0}})}
  const nw=n=>29+14*Math.sqrt(Math.min(n.b,4))+(n.r?26:0)+(n.sa!=null?9:0)+(n.gr?13:0);          // room a note takes, by its length (and its sharp/flat)
  const fits=bs=>{if(nn)return true;const ns=bs.flat(),tot=ns.reduce((a,n)=>a+nw(n),0),av=W-110-Math.abs(s.ks||0)*10-bs.filter(b=>b[0].ts).length*TSW;return ns.every(n=>av*nw(n)/tot>=(n.a&&n.b<.5?28:18))};   // every note still gets room for its name (a sixteenth with ♯/♭ needs more: its name is wider, 9.12 בוקר)
  // four bars on a line, like a printed songbook; a pickup doesn't count, so the first line has it + four full bars (Mali, 7.12), if there's room
  const p0=s.pk&&fits(bars.slice(0,per+1))?per+1:per,sys=[];for(let i=0,n;i<bars.length;i+=n){n=i?per:p0;while(n>1&&!fits(bars.slice(i,i+n)))n--;for(let j=0;j<n-1&&i+j<bars.length;j++)if(bars[i+j].slice(-1)[0].sec&&!bars[i+j].slice(-1)[0].sec2){n=j+1;break}sys.push(bars.slice(i,i+n))}   // a line with many short notes gets fewer bars, so every name still fits
  let o='';const f=v=>(+v).toFixed(1);
  const ln=(x1,y1,x2,y2,w=1.3)=>o+=`<line x1="${f(x1)}" y1="${f(y1)}" x2="${f(x2)}" y2="${f(y2)}" stroke="${INK}" stroke-width="${w}"/>`;
  const gl=(k,x,y,c=INK,cl='')=>o+=`<path${cl?` class="${cl}"`:''} d="${MG[k].p}" fill="${c}" transform="translate(${f(x)} ${f(y)}) scale(${K} ${-K})"/>`;
  const gw=k=>MG[k].w*K,ks=s.ks||0,ksw=Math.abs(ks)*10;
  const parts=[];let barNo=s.pk?0:1,carry=null,slOpen=false;   // slOpen = a slur that goes on into the next line   // a pickup bar isn't counted; carry = a rest that opens the next bar
  sys.forEach((bs,si)=>{o='';
    const y0=top,yb=y0+4*S,yD=d=>yb-(d-2)*S/2;       // yb = bottom line (מי)
    const x0=L0,x1=W-L0;
    gl('gClef',x0+5,yD(4));
    if(ks)(ks<0?KS_FLAT:KS_SHARP).slice(0,Math.abs(ks)).forEach((d,i)=>gl(ks<0?'flat':'sharp',x0+38+i*10,yD(d)));
    let head=40+ksw;
    const num=(t,y,tx)=>{const ds=[...t];let w=ds.reduce((c,d)=>c+gw('t'+d),0),x=tx-w/2+7;ds.forEach(d=>{gl('t'+d,x,y);x+=gw('t'+d)})},tsig=(m,tx)=>{const[a,b]=m.split('/');num(a,yD(8),tx);num(b,yD(4),tx)};
    if(si===0){tsig(s.m,x0+46+ksw);head+=30}
    else o+=`<text x="${x0+1}" y="${y0-9}" font-size="11" font-style="italic" font-family="'Times New Roman',Georgia,serif" fill="${INK}">${barNo}</text>`;
    const last=si===sys.length-1||bs[bs.length-1].slice(-1)[0].sec&&!bs[bs.length-1].slice(-1)[0].sec2,lastN=bs[bs.length-1].slice(-1)[0],need=bs.reduce((a,b)=>a+b.reduce((c,n)=>c+nw(n),0)+(b[0].ts?TSW:0)+(b[0].sa!=null?AW:0)+(b[b.length-1].rep?10:0)+b.reduce((c,n,i)=>c+(i&&n.sa!=null&&isDot(b[i-1])?DA:0),0),0)+bs.length*10+(carry?26:0)-(lastN.rnext?26:0);   // a rest that opens a bar is counted on the line it sits on
    const FX=bs.filter(b=>b[0].ts).length*TSW,room=x1-x0-head-8-bs.filter(b=>b[0].rs).length*18,k=last&&need<room*.7?1.15:(room-FX)/(need-FX);   // a time signature inside the line keeps its full width (it was squeezed into the next note)   // a short last line keeps natural spacing
    let x=x0+head;const placed=[],bl=[],rests=[],rp=[];
    const vx=[];bs.forEach(bar=>{x+=5*k;if(bar[0].rs){rp.push([x-3*k,1]);x+=18}const bx0=x-5*k;if(bar[0].ts){tsig(bar[0].ts,x+TSW/2-7);x+=TSW}if(bar[0].sa!=null)x+=AW;if(carry){const r=26*k;rests.push([x+r*.45,carry.r]);x+=r;carry=null}
      let pd=false;bar.forEach(n=>{if(pd&&n.sa!=null)x+=DA;pd=isDot(n);const w=(nw(n)-(n.rnext?26:0))*k,r=n.r&&!n.rnext?26*k:0;placed.push({n,x:x+(w-r)*.35+(n.sa!=null?5*k:0)+(n.gr?9*k:0),y:yD(n.d),rx:r?x+w-r*.55:0,xe:x+w});if(n.rnext)carry=n;x+=w});x+=5*k;
      if(bar.vol)vx.push([bar,bx0,x]);if(bar[bar.length-1].rep){x+=8*k;bl.push([x-5,1.4]);bl.push([x+.5,5]);rp.push([x-10,-1]);x+=2.5}else if(bar[bar.length-1].fin){bl.push([x-5,1.4]);bl.push([x+.5,5]);x+=2.5}else if(bar[bar.length-1].sec){bl.push([x-3.5,1.3]);bl.push([x,1.3])}else bl.push([x,1.4])});
    barNo+=bs.length;
    if(tab){   // guitar tab: 6 lines (high E on top), a fret number on the string for each note, first position
      const OPEN=[64,59,55,50,45,40],xe=Math.min(x+(bl.length&&bl[bl.length-1][1]>2?3:0),x1);
      for(let q=0;q<6;q++)ln(x0,ty0+q*TS,xe,ty0+q*TS,.9);
      bl.forEach(([bx,w])=>ln(bx,ty0-.5,bx,ty0+5*TS+.5,w));
      o+=`<text x="${x0+4}" y="${ty0+13}" font-size="11" font-weight="700" fill="${INK}" font-family="Rubik,system-ui,sans-serif">T</text><text x="${x0+4}" y="${ty0+27}" font-size="11" font-weight="700" fill="${INK}" font-family="Rubik,system-ui,sans-serif">A</text><text x="${x0+4}" y="${ty0+41}" font-size="11" font-weight="700" fill="${INK}" font-family="Rubik,system-ui,sans-serif">B</text>`;
      placed.forEach(({n,x})=>{const m=60+12*Math.floor(n.d/7)+[0,2,4,5,7,9,11][mod(n.d,7)]+(n.a||0)-12;let best=null;
        let mm=m;while(mm<40)mm+=12;   // lower than the guitar's low E: play it an octave up
        OPEN.forEach((om,si)=>{const fr=mm-om;if(fr>=0&&fr<=12&&(!best||fr<best.fr))best={si,fr}});if(!best)return;
        const yy=ty0+best.si*TS,t=String(best.fr),w=t.length*6.4+3;
        o+=`<rect x="${f(x-w/2)}" y="${f(yy-5.5)}" width="${f(w)}" height="11" fill="#fff"/><text class="fret" x="${f(x)}" y="${f(yy+4)}" font-size="11" font-weight="700" text-anchor="middle" fill="${INK}" font-family="Rubik,system-ui,sans-serif">${t}</text>`})}
    for(let q=0;q<5;q++)ln(x0,y0+q*S,Math.min(x+(bl.length&&bl[bl.length-1][1]>2?3:0),x1),y0+q*S,1);   // staff ends at the last bar line
    bl.forEach(([bx,w])=>ln(bx,y0-.65,bx,yb+.65,w));
    // repeat signs: a thick + thin line and two dots facing the music that repeats
    rp.forEach(([rx,dir])=>{if(dir>0){ln(rx+1.5,y0-.65,rx+1.5,yb+.65,5);ln(rx+6.5,y0-.65,rx+6.5,yb+.65,1.4)}const dx=dir>0?rx+11:rx;[5,7].forEach(d=>o+=`<circle cx="${f(dx)}" cy="${f(yD(d))}" r="1.9" fill="${INK}"/>`)});
    // 1st / 2nd endings: a bracket above the bars, with "1." / "2."
    vx.forEach(([bar,a,z])=>{const yv=y0-17;ln(a+1,yv,z-1,yv,1.2);if(bar.vfirst){ln(a+1,yv,a+1,yv+9,1.2);o+=`<text x="${f(a+5)}" y="${f(yv+10)}" font-size="11" font-weight="700" fill="${INK}" font-family="Rubik,system-ui,sans-serif">${bar.vol}.</text>`}if(bar.vend&&bar.vol===1)ln(z-1,yv,z-1,yv+9,1.2)});
    // rests
    [...placed.filter(p=>p.rx).map(p=>[p.rx,p.n.r]),...rests].forEach(([rx,r])=>r>=1?gl('restQuarter',rx-6.7,yD(6)):gl('rest8',rx-6.2,yD(6)));
    // breath marks: a comma above the staff, just before the next note
    placed.filter(p=>p.n.br).forEach(p=>{o+=`<text class="br" x="${f(p.xe-7)}" y="${f(y0-7)}" font-size="26" font-weight="700" text-anchor="middle" fill="${INK}" font-family="Georgia,'Times New Roman',serif">,</text>`});
    // fermata: an arc with a dot above the note
    placed.filter(p=>p.n.fe).forEach(p=>{const fx=p.x,fy=Math.min(y0-9,p.y-(p.n.b>=4?13:36));o+=`<path class="fe" d="M${f(fx-9)} ${f(fy)}A9 9 0 0 1 ${f(fx+9)} ${f(fy)}L${f(fx+7.6)} ${f(fy)}A7.6 6.3 0 0 0 ${f(fx-7.6)} ${f(fy)}Z" fill="${INK}"/><circle cx="${f(fx)}" cy="${f(fy-1.8)}" r="1.6" fill="${INK}"/>`});
    // trill (tr), staccato dots, staccatissimo wedges and slurs (Mali 11.12): dots/wedges/slurs sit away from the stem, tr always above
    const sUp=n=>n.grp?n.up:n.d<6;
    placed.filter(p=>p.n.tr).forEach(p=>{const ty=Math.min(y0-7,sUp(p.n)?p.y-42:p.y-12);o+=`<text class="tr mk" x="${f(p.x)}" y="${f(ty)}" font-size="15" font-weight="700" font-style="italic" text-anchor="middle" fill="${INK}" font-family="Georgia,'Times New Roman',serif">tr</text>`});
    placed.filter(p=>p.n.st||p.n.wd).forEach(p=>{const up=sUp(p.n),dy=up?1:-1,ev=mod(p.n.d,2)===0,my=yD(p.n.d-dy*(ev?3:2));   // in the next free space away from the stem (clear of the note head)
      if(p.n.st)o+=`<circle class="st mk" cx="${f(p.x)}" cy="${f(my)}" r="1.9" fill="${INK}"/>`;
      else o+=`<path class="st mk" d="M${f(p.x-2.3)} ${f(my+dy*3.5)}L${f(p.x+2.3)} ${f(my+dy*3.5)}L${f(p.x)} ${f(my-dy*3.5)}Z" fill="${INK}"/>`});
    {const ends=[];let a=slOpen?{x:x0+head-6,y:null,cont:1}:null;placed.forEach(p=>{if(p.n.sc&&a){ends.push([a,p]);a=null}if(p.n.so)a=p});
      if(a){const lp=placed[placed.length-1];if(lp!==a||a.cont)ends.push([a,{x:Math.min(x1-3,lp.xe+3),y:null,cont:1}])}slOpen=!!a&&!placed[placed.length-1].n.fin;
      ends.forEach(([a2,b2])=>{const na=a2.n||b2.n,below=sUp(na),ya=a2.y!=null?a2.y:b2.y,yz=b2.y!=null?b2.y:ya,xa=a2.x+(a2.cont?0:1.5),xb=b2.x-(b2.cont?0:1.5),off=below?8:-8,h=Math.max(4,Math.min(11,(xb-xa)*.13))*(below?1:-1),
        ay=ya+off,by=yz+off,ext=below?Math.max(ay,by):Math.min(ay,by),mx=(xa+xb)/2,my=ext+h*1.5;o+=`<path class="sl mk" d="M${f(xa)} ${f(ay)}Q${f(mx)} ${f(my)} ${f(xb)} ${f(by)}Q${f(mx)} ${f(my-(below?2:-2))} ${f(xa)} ${f(ay)}Z" fill="${INK}"/>`})}
    // grace notes: a small sixteenth (stem up, flag) just before the note, with a small slur to it
    placed.filter(p=>p.n.gr).forEach(p=>{const g=p.n.gr,gy=yD(g.d),z=.62,hw=gw('nhBlack')*z,gx=p.x-gw('nhBlack')/2-(p.n.sa!=null?gw('sharp')+5:0)-hw-5,sx=gx+hw-.5,ey=gy-24;
      for(let d=0;d>=g.d;d-=2)ln(gx-2.5,yD(d),gx+hw+2.5,yD(d),1.2);for(let d=12;d<=g.d;d+=2)ln(gx-2.5,yD(d),gx+hw+2.5,yD(d),1.2);
      o+=`<g class="gr"><path d="${MG.nhBlack.p}" fill="${INK}" transform="translate(${f(gx)} ${f(gy)}) scale(${K*z} ${-K*z})"/>`;ln(sx,gy-1.2,sx,ey,1);
      o+=`<path d="${MG.flag16Up.p}" fill="${INK}" transform="translate(${f(sx-.4)} ${f(ey)}) scale(${K*z} ${-K*z})"/>`;
      const ax=gx+hw*.5,bx=p.x-3,ay=gy+5,by=p.y+6,my=Math.max(ay,by)+4;o+=`<path d="M${f(ax)} ${f(ay)}Q${f((ax+bx)/2)} ${f(my)} ${f(bx)} ${f(by)}Q${f((ax+bx)/2)} ${f(my-1.4)} ${f(ax)} ${f(ay)}Z" fill="${INK}"/></g>`});
    // notes
    const groups={};
    placed.forEach(p=>{const {n,x,y}=p,b=n.b,base=b>=4?4:b>=2?2:b>=1?1:b>=.5?.5:.25,dot=Math.abs(b-base*1.5)<.01;
      const hk=base>=4?'nhWhole':base>=2?'nhHalf':'nhBlack',hw=gw(hk),hx=x-hw/2;
      for(let d=0;d>=n.d;d-=2)ln(hx-4,yD(d),hx+hw+4,yD(d),1.6);for(let d=12;d<=n.d;d+=2)ln(hx-4,yD(d),hx+hw+4,yD(d),1.6);
      const col=n.a?INK:NOTE_COL[mod(n.d,7)];
      gl(hk,hx,y,col,'nh');
      if(dot)gl('dot',hx+hw+3,y-(n.d%2?0:S/2));
      if(n.sa!=null){const ak=n.sa<0?'flat':n.sa>0?'sharp':'natural';gl(ak,hx-gw(ak)-2.5,y)}
      o+=`<text class="nn" x="${f(x)}" y="${yb+28}" font-size="10.5" font-weight="700" text-anchor="middle" fill="${col}">${nm(n)}</text>`;
      if(base>=4)return;
      if(n.grp){(groups[n.grp]=groups[n.grp]||[]).push({...p,hx,hw,base});return}
      const up=n.d<6,sx=up?hx+hw-.6:hx+.6,ey=up?y-35:y+35;ln(sx,up?y-1.7:y+1.7,sx,ey,1.2);
      if(base<1)gl((base===.5?'flag8':'flag16')+(up?'Up':'Down'),sx-.6,ey)});
    Object.values(groups).forEach(g2=>{const up=g2[0].n.up,ys=g2.map(p=>p.y),by=up?Math.min(...ys)-32:Math.max(...ys)+32;
      const sx=g2.map(p=>up?p.hx+p.hw-.6:p.hx+.6);g2.forEach((p,i)=>ln(sx[i],up?p.y-1.7:p.y+1.7,sx[i],by,1.2));
      const bm=(a,b,off)=>o+=`<rect x="${f(Math.min(a,b)-.6)}" y="${f(up?by+off:by-off-5)}" width="${f(Math.abs(b-a)+1.2)}" height="5" fill="${INK}"/>`;
      if(g2.length===1&&g2[0].base<1)gl((g2[0].base===.5?'flag8':'flag16')+(up?'Up':'Down'),sx[0]-.6,by);
      if(g2.length>1)bm(sx[0],sx[sx.length-1],0);for(let i=0;i<g2.length-1;i++)if(g2[i].base<.5&&g2[i+1].base<.5)bm(sx[i],sx[i+1],7.5);
      if(g2.length>1)g2.forEach((p,i)=>{if(p.base<.5&&!(g2[i-1]&&g2[i-1].base<.5)&&!(g2[i+1]&&g2[i+1].base<.5)){const st=7;bm(sx[i],i?sx[i]-st:sx[i]+st,7.5)}})});   // a lone sixteenth in a beamed group (dotted eighth + sixteenth): a short second beam
    parts.push(o)});
  return parts.map(p=>`<div class="sys"><svg xmlns="http://www.w3.org/2000/svg" viewBox="0 6 ${W} ${sysH}" width="100%" style="display:block;direction:ltr;font-family:Rubik,system-ui,sans-serif;color:${INK}">${p}</svg></div>`).join('')}
function printSong(s){
  const w=window.open('','_blank');if(!w)return;
  const base=/^(localhost|127\.)/.test(location.hostname)?new URL('../',location.href).href:document.querySelector('link[rel=canonical]').href,site='malieli.github.io/ma-hatav';
  w.document.write(`<!doctype html><html lang="he" dir="rtl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${s.t} · תו-לי | רה דיאז</title><link rel="preconnect" href="https://fonts.googleapis.com"><link href="https://fonts.googleapis.com/css2?family=Rubik:wght@400;600;700;800&display=swap" rel="stylesheet">
<style>@page{size:A4;margin:14mm}*{box-sizing:border-box}body{margin:0;background:#eef3f8;font-family:Rubik,system-ui,sans-serif;color:#1f2340}
.page{max-width:210mm;margin:16px auto;background:#fff;padding:14mm;min-height:270mm;display:flex;flex-direction:column;box-shadow:0 4px 24px rgba(31,35,64,.12)}
.brand{display:flex;align-items:center;gap:10px;padding-bottom:12px;border-bottom:3px solid #ffc928}.brand img{height:54px}.brand b{font:800 26px Rubik,sans-serif}.brand span{margin-inline-start:auto;font-size:13px;opacity:.6;direction:ltr}
h1{font:800 34px/1.1 Rubik,sans-serif;margin:26px 0 4px;text-align:center}.sub{text-align:center;opacity:.7;margin:0 0 22px;font-size:16px}
.music{flex:1}.foot{margin-top:18px;padding-top:10px;border-top:1px solid #dfe3ec;display:flex;justify-content:space-between;font-size:12px;opacity:.65}.foot span{direction:ltr}
.bar{position:sticky;top:0;display:flex;flex-wrap:wrap;align-items:center;gap:8px 18px;justify-content:center;padding:10px;background:#1f2340;color:#fff;font:500 15px Rubik,sans-serif}.bar label{display:flex;align-items:center;gap:6px;cursor:pointer}.bar input{width:18px;height:18px;accent-color:#ffc928}
.mono .nh{fill:#1f2340}.nonames .nn{display:none}.bar button{font:700 16px Rubik,sans-serif;border:0;border-radius:999px;padding:10px 22px;background:#ffc928;color:#1f2340;cursor:pointer}
@media print{body{background:#fff}.bar{display:none}.page{margin:0;padding:0;box-shadow:none;min-height:auto;max-width:none}.sys,.foot{break-inside:avoid;page-break-inside:avoid}h1,.sub,.brand{break-after:avoid;page-break-after:avoid}.music{flex:none}}</style></head><body>
<div class="bar"><button onclick="print()">הדפסה / שמירה כ־PDF</button><label><input type="checkbox" checked onchange="document.body.classList.toggle('mono',!this.checked)"> תווים צבעוניים</label><label><input type="checkbox" checked onchange="document.body.classList.toggle('nonames',!this.checked)"> עם שמות התווים</label></div>
<div class="page"><div class="brand"><img src="${base}logo-clef.png" alt=""><b>תו-לי<small style="display:block;font:600 12px Rubik,sans-serif;opacity:.6;margin-top:3px">רה דיאז – מדברים מוזיקה</small></b><span>${site}</span></div>
<h1>${s.t}</h1><p class="sub">${s.c} · משקל ${s.m}</p><div class="music">${sheetSVG(s)}</div>
<div class="foot"><div>תו-לי · רה דיאז – מדברים מוזיקה</div><span>${site}</span></div></div></body></html>`);
  w.document.close()}
function startSong(s){ac();closePops();firstWait=false;$('readyHint').classList.remove('on');stopSong();song=playable(s);songBeginView();songPos=0;nextSpawnAt=0;score=0;done=0;hot=0;active=[];leaving=[];old=[];last=null;pauseUntil=now+.9;ch.jump=null;sel=-1;showSel();st='play';
  $('start').classList.add('hide');$('end').classList.add('hide');hud()}
function songEnd(){stopSong();hearing=false;setHear(false);st='end';save();hud();const s=song,len=.5;setPose('happy',2);$('fill').style.width='100%';
  const sk=SV.stars;setTimeout(()=>{$('stars').innerHTML=`<div class="songDone" aria-hidden="true">✓</div>`+[0,1,2,3,4].map(i=>`<span class="${i<sk?'on':''}">★</span>`).join('');$('endImg').src=SPR.happy;$('endTitle').textContent=`הגעת לסוף ${s.t}!`;
    $('endTxt').textContent=`${sk===5?'כל חמשת הכוכבים!':sk+' כוכבים מתוך 5'} · ${score} מתוך ${s.notes.length} תווים נכונים`;$('songEndBtns').hidden=false;$('hofBox').hidden=true;
    $('end').classList.remove('hide')},len*1000+300)}
renderSongs();
$('songList').addEventListener('click',e=>{
  const h=e.target.closest('[data-hear]');
  if(h){ac();const i=+h.dataset.hear;if(previewing===i){stopSong();renderSongs();return}const len=playSong(gameSong(SONGS[i]));previewing=i;renderSongs();previewT=setTimeout(()=>{previewing=-1;renderSongs()},len*1000+400);return}
  const b=e.target.closest('[data-song]');if(b&&!b.disabled){stopSong();startSong(gameSong(SONGS[+b.dataset.song]))}});
SHB.addEventListener('click',e=>{e.stopPropagation();if(!song)return;ac();
  if(songSrc.length&&hearing){stopSong();hearing=false;setHear(false);return}
  const len=playSong(song);hearing=true;setHear(true);previewT=setTimeout(()=>{hearing=false;setHear(false)},len*1000+300)});
let hearing=false;
SPB.addEventListener('click',e=>{e.stopPropagation();if(song)printSong(song)});
$('replayBtn').addEventListener('click',()=>{if(song){ac();setPose('happy',playSong(song))}});
$('otherSong').addEventListener('click',e=>{e.stopPropagation();openPop('songPop','songBtn')});
function closePops(){if($('popArrow'))$('popArrow').style.display='none';if(previewing>=0){stopSong();renderSongs()}['gearPop','songPop','profPop','lbPop'].forEach(id=>$(id).hidden=true);$('lbBtn').setAttribute('aria-expanded','false');$('profBtn').setAttribute('aria-expanded','false');$('gearBtn').setAttribute('aria-expanded','false');$('songBtn').setAttribute('aria-expanded','false')}
function placePop(id,btn){const p=$(id),r=$(btn).getBoundingClientRect(),w=p.offsetWidth,m=10,cx=r.left+r.width/2;
  const left=Math.max(m,Math.min(innerWidth-w-m,cx-w/2)),top=r.bottom+12;
  Object.assign(p.style,{left:left+'px',right:'auto',top:top+'px',maxHeight:`calc(100dvh - ${top+m}px)`});p.style.setProperty('--ox',(cx-left)+'px');
  let a=$('popArrow');if(!a){a=document.createElement('div');a.id='popArrow';a.className='popArrow';document.body.appendChild(a)}
  Object.assign(a.style,{left:(cx-8)+'px',top:(top-7)+'px',display:''})}
function profInitial(){return(PROF.name.trim()[0]||'')}
// six characters to pick from; 0 = the first letter of the name
const RESDIR='../results/';[0,1,2].forEach(i=>{const im=new Image();im.src=RESDIR+['res-sad','res-good','res-win'][i]+'.webp'});
const AVS=['זמר','כנרת','מנצחת','מלחין מהורהר','מלחינה','מלחין'],AVDIR='../avatars/';
function paintProfBtn(){const b=$('profAvBtn'),c=profInitial();b.classList.toggle('has',!!(c||PROF.av));b.classList.toggle('pic',!!PROF.av);
  if(PROF.av)b.innerHTML=`<img src="${AVDIR}head${PROF.av}.webp" alt="">`;else if(c)b.textContent=c;else b.innerHTML=PROFSVG}
const PROFSVG=document.getElementById('profAvBtn').innerHTML;
const MONTHS=['ינואר','פברואר','מרץ','אפריל','מאי','יוני','יולי','אוגוסט','ספטמבר','אוקטובר','נובמבר','דצמבר'];
const PERSON='<svg viewBox="0 0 24 24" fill="currentColor"><circle cx="12" cy="8.5" r="4.2"/><path d="M3.8 21c1.1-4.1 4.3-6.2 8.2-6.2s7.1 2.1 8.2 6.2z"/></svg>';
function paintAvatar(){const c=profInitial(),a=$('profAv');a.classList.toggle('empty',!c&&!PROF.av);a.classList.toggle('full',!!PROF.av);
  a.innerHTML=PROF.av?`<img src="${AVDIR}full${PROF.av}.webp" alt="${AVS[PROF.av-1]}">`:(c||PERSON);
  $('avPick').innerHTML=[0,1,2,3,4,5,6].map(i=>`<button type="button" role="radio" aria-checked="${PROF.av===i}" aria-label="${i?AVS[i-1]:'האות הראשונה של השם'}" data-av="${i}">${i?`<img src="${AVDIR}head${i}.webp" alt="">`:(c||PERSON)}</button>`).join('');$('profWho').textContent=PROF.name.trim()||'הפרופיל שלי'}
function renderProf(){const all=Object.values(S),n=all.reduce((a,s)=>a+s.n,0),ok=all.reduce((a,s)=>a+s.ok,0),ps=pool();
  $('profName').value=PROF.name;$('profMail').value=PROF.mail;paintAvatar();
  const d=new Date(PROF.since);$('profSince').textContent=`הצטרפת ב${MONTHS[d.getMonth()]} ${d.getFullYear()}`;
  const open=!PROF.name.trim();$('profFields').hidden=!open;$('profEdit').setAttribute('aria-expanded',open);
  const tiles=[['🔥',dayRunNow(),'ימים ברצף'],['⭐',L+1,'רמה'],['🎵',ps.length,'צלילים פתוחים'],['✅',ok,'תשובות נכונות'],['🎯',n?Math.round(ok/n*100)+'%':'–','דיוק'],['🎮',PROF.rounds,'סבבים']];
  $('profStats').innerHTML=tiles.map(([ic,v,l])=>`<div class="stat"><span class="ic">${ic}</span><div><b>${v}</b><small>${l}</small></div></div>`).join('');
  const L2=achList().map(a=>({...a,k:a.tiers.filter(x=>a.v>=x).length?2:Math.min(.99,a.v/(a.tiers.find(x=>a.v<x)||1))})).sort((a,b)=>b.k-a.k);let earned=0,totalT=0;
  $('profAch').innerHTML=L2.map((a,ix)=>{const done_=a.tiers.filter(x=>a.v>=x).length;earned+=done_;totalT+=a.tiers.length;
    const next=a.tiers.find(x=>a.v<x),top=done_===a.tiers.length,prev=done_?a.tiers[done_-1]:0;
    const pct=top?100:Math.round(Math.max(0,a.v-prev)/(next-prev)*100);
    const desc=top?a.d(a.tiers[a.tiers.length-1]):a.d(next);
    const lvl=a.tiers.length>1?`<em>שלב ${Math.min(done_+1,a.tiers.length)}</em>`:'';
    const firstOpen=L2.findIndex(x=>!x.tiers.some(y=>x.v>=y));return `<div class="ach${done_?'':' locked'}${done_||ix===firstOpen?'':' later'}${!done_&&ix===firstOpen?' next':''}"><span class="medal"><span>${a.ic}</span>${lvl}</span><div class="txt">${!done_&&ix===firstOpen?`<span class="achNext">${earned?'ההישג הבא':'ההישג הראשון שלך מחכה'}</span>`:''}<b>${a.t}</b><small>${desc}${top?' ✓':` · ${Math.min(a.v,next)} / ${next}`}</small>${top?'':`<div class="bar"><i style="width:${pct}%"></i></div>`}</div></div>`}).join('');
  $('achCount').textContent=`${earned} מתוך ${totalT}`;$('profAch').classList.remove('all');$('achAll').textContent='לכל ההישגים';
  $('profNotes').innerHTML=ps.map(it=>{const s=S[key(it)],m=s&&s.n?Math.round(Math.max(.05,Math.min(1,(s.m-.3)/.7))*100):0;
    return `<div class="nb" title="${longName(it)}"><i style="--m:${m}%;--c:${NOTE_COL[mod(it.d,7)]}"></i>${nm(it)}${it.d>=7?'<sup>↑</sup>':''}</div>`}).join('');
  const tried=ps.filter(it=>S[key(it)]&&S[key(it)].n>=3);
  if(tried.length>1){const w=tried.reduce((a,b)=>S[key(a)].m<=S[key(b)].m?a:b),s=tried.reduce((a,b)=>S[key(a)].m>=S[key(b)].m?a:b);
    $('profTip').textContent=`הכי חזק: ${longName(s)}. כדאי לתרגל: ${longName(w)}.`}else $('profTip').textContent='משחקים עוד קצת, ופה יופיע מה הכי חזק ומה כדאי לתרגל.';
  $('profHist').innerHTML=PROF.hist.length?PROF.hist.map(h=>{const d=new Date(h.t);return `<li><span>${d.getDate()}.${d.getMonth()+1} · רמה ${h.L}</span><span>${h.ok} מתוך ${h.n} נכונים</span></li>`}).join(''):'<li class="none">עוד לא סיימת סבב</li>'}
// settings and songs get the same card + veil as the profile (built once, from their existing content)
for(const id of['gearPop','songPop','lbPop']){const p=$(id),card=document.createElement('div');card.className='profCard menuCard';
  card.innerHTML='<button class="profClose" aria-label="סגירה">✕</button>';while(p.firstChild)card.appendChild(p.firstChild);p.appendChild(card);p.classList.add('sheet');
  card.querySelector('.profClose').addEventListener('click',e=>{e.stopPropagation();closePops()});
  p.addEventListener('pointerdown',e=>{if(e.target===e.currentTarget)closePops()})}
const menuOpen=()=>!$('gearPop').hidden||!$('songPop').hidden||!$('profPop').hidden||!$('lbPop').hidden;
function barH(){const b=document.querySelector('.top');if(b)document.documentElement.style.setProperty('--barH',b.offsetHeight+'px')}
barH();addEventListener('resize',barH);
function openPop(id,btn){const o=$(id).hidden;closePops();if(id==='songPop')renderSongs();if(id==='profPop')renderProf();if(o){$(id).hidden=false;$(id).scrollTop=0;$(btn).setAttribute('aria-expanded','true')}}
addEventListener('resize',()=>{void 0});

// ---------- input ----------
$('kb').addEventListener('pointerdown',e=>{const el=e.target.closest('[data-pc]');if(!el)return;e.preventDefault();if(paused)return;const p=+el.dataset.pc,o=+el.dataset.oct||0;
  if(intro){introKey(p,EXACT?o:undefined);return}
  if(st!=='play'||!active.length){play(60+p+12*o,.6);return}answer(p,EXACT?o:undefined)});
let firstWait=false;
function toReady(){start();firstWait=true;pauseUntil=Infinity;   // nothing else arrives until DO is pressed
  active.push({d:0,a:0,b:0,x:Math.max(W*.55,charX+gap*4),v:(W-gap*1.4-charX-gap*2.2)/travel(),st:'',answered:false,landed:false,arrivedAt:now,rt:0,wait:Infinity,born:now-1,opening:true});
  last=ITEMS[0];$('readyHint').classList.add('on')}
$('kbHelpBtn').addEventListener('click',e=>{const o=$('kbHelp').hidden;$('kbHelp').hidden=!o;e.currentTarget.setAttribute('aria-expanded',o)});
$('goBtn').addEventListener('click',()=>EMBED?startSong(SONGS[LINKED]):toReady());
$('followBtn').addEventListener('click',()=>{startSong(SONGS[LINKED]);if(!MIC.live)micOn()});   // song page: play on a real instrument, the marker follows
$('howBtn').addEventListener('click',()=>{$('start').classList.remove('home');$('goBtn').textContent='הבנתי'});$('resetBtn').addEventListener('click',()=>{L=0;S={};F=.4;save();resumeText();toReady()});$('endTitle').after($('stars'));
$('stars').addEventListener('click',e=>{const c=e.target.closest('.noteChip');if(c){e.stopPropagation();ac();play(+c.dataset.m,.9)}});
$('againBtn').addEventListener('click',toReady);
function goHome(){$('end').classList.add('hide');st='menu';done=0;song=null;active=[];leaving=[];old=[];save();resumeText();hud();$('start').classList.remove('hide')}
$('endClose').addEventListener('click',goHome);
addEventListener('keydown',e=>{
  if(e.target&&e.target.tagName==='INPUT')return;
  if(e.key==='Escape'&&menuOpen()){closePops();return}
  if(e.key==='Escape'||e.code==='KeyP'){if(paused)resumeGame();else if(st==='play'){e.preventDefault();pauseGame()}return}
  if(paused)return;
  if(st!=='play'){
    if((e.key==='Enter'||e.key===' ')&&document.activeElement.tagName!=='BUTTON'&&st!=='end'){e.preventDefault();toReady()}return}
  // numbers 1–7 = דו..סי; with Shift = דיאז (♯), with Alt / Option = במול (♭)
  // + / # before a number = דיאז, - before a number = במול (handy on the numeric keypad, where Shift+number does not work)
  if(['+','=','#'].includes(e.key)||e.code==='NumpadAdd'){e.preventDefault();setPend(1);return}
  if(e.key==='-'||e.code==='NumpadSubtract'){e.preventDefault();setPend(-1);return}
  const acc=e.shiftKey?1:e.altKey?-1:pend;
  const dg=/^(?:Digit|Numpad)([1-7])$/.exec(e.code||'')||(/^[1-7]$/.test(e.key)?[0,e.key]:null);
  if(dg&&!e.ctrlKey&&!e.metaKey){e.preventDefault();setPend(0);answer(mod(WHITE_PC[+dg[1]-1]+acc,12));return}
  const code=(e.code||'').replace(/^Key/,''),Li='CDEFGAB'.indexOf(code);
  if((e.code||'').startsWith('Key')&&Li>=0&&!e.ctrlKey&&!e.metaKey){e.preventDefault();setPend(0);answer(mod(WHITE_PC[Li]+acc,12));return}
  const up=e.key==='ArrowUp'||e.key==='ArrowRight',down=e.key==='ArrowDown'||e.key==='ArrowLeft';
  if(up||down){e.preventDefault();sel=sel<0?(up?0:11):Math.max(0,Math.min(11,sel+(up?1:-1)));showSel()}
  else if((e.key===' '||e.key==='Enter')&&sel>=0){e.preventDefault();answer(sel)}
});

// ---------- loop ----------
const still=()=>firstWait||st==='menu'||!!intro;
function update(dt){
  introStep();
  if(still()){if(intro){parts=parts.filter(p=>(p.life-=dt*.9)>0);parts.forEach(p=>{p.x+=p.vx*dt;p.y+=p.vy*dt;p.vy+=gap*9*dt})}else parts=[];return}
  const speed=st==='play'?(W*.8)/travel():gap*1.2;
  clouds.forEach(c=>{c.x-=speed*.06*c.s*dt/W;if(c.x<-.2)c.x=1.2});
  deco.forEach(d=>{d.x-=speed*.18*d.s*dt/W;if(d.x<-.05){d.x=1.05;d.y=.2+Math.random()*.5}});
  parts=parts.filter(p=>(p.life-=dt*1.4)>0);parts.forEach(p=>{p.x+=p.vx*dt;p.y+=p.vy*dt;p.vy+=gap*14*dt});
  old.forEach(n=>n.x-=n.v*dt);old=old.filter(n=>n.x>-gap*4);
  if(st!=='play')return;
  if(pendingIntro&&!intro&&!active.length&&!leaving.length&&(song||done<roundLen())){startIntro(pendingIntro);pendingIntro=null}
  if(pendingIntro||intro){}
  else if(song)songStep()
  else if(done+active.length<roundLen()&&now>=pauseUntil&&active.length<maxOnScreen()&&(!active.length||active[active.length-1].x<W-gap*1.4-spacing()))spawn();
  const sx=charX+gap*2.2;
  if(!song)active.forEach((c,k)=>{
    const minX=k===0?sx:active[k-1].x+gap*(song?1.7:3.2);c.x=Math.max(minX,c.x-c.v*dt);
    if(k===0){if(c.x<=sx&&!c.arrivedAt)c.arrivedAt=now}else c.arrivedAt=0});
  if(active.length&&active[0].arrivedAt&&now-active[0].arrivedAt>=active[0].wait)miss();
  // an answered note shows its result where it is, then fades away (no pile-up at the left)
  leaving.forEach(c=>{c.x-=c.v*dt*.4;if(!c.landed){c.landed=true;if(c.st==='yes'){burst(c.x,c.sy!=null?c.sy:yOf(c.d));setPose('happy',1.2)}}});
  leaving=leaving.filter(c=>now-c.rt<.95);
  if((!pendingIntro||!song)&&!intro&&done>=roundLen()&&!active.length&&!leaving.length&&st==='play')(song?songEnd():endRound());
  if(st==='play'&&!song&&!intro&&done>=roundLen()){endWait=endWait||now;if(now-endWait>2){pendingIntro=null;active=[];leaving=[];endRound()}}else endWait=0;
}
function drawStem(n,x,col){const d=n.d,y=yOf(n.d),rx=gap*.62,ry=gap*.44,b=n.b||1,base=b>=4?4:b>=2?2:b>=1?1:b>=.5?.5:.25;
  g.strokeStyle=col;g.fillStyle=col;g.lineWidth=Math.max(2,gap*.07);
  if(base<4){const up=n.grp?n.up:d<6,sx2=up?x+rx*.92:x-rx*.92,ey=up?y-gap*3.3:y+gap*3.3;
    g.beginPath();g.moveTo(sx2,up?y-ry*.2:y+ry*.2);g.lineTo(sx2,ey);g.stroke();
    const flags=base===.5?1:base===.25?2:0;
    const dir=up?1:-1;g.save();g.lineWidth=Math.max(2,gap*.13);g.lineCap='round';
    for(let k=0;k<flags;k++){const fy=ey+dir*k*gap*.6;g.beginPath();g.moveTo(sx2,fy);
      g.bezierCurveTo(sx2+gap*.1,fy+dir*gap*.45,sx2+gap*.95,fy+dir*gap*.7,sx2+gap*.55,fy+dir*gap*1.55);g.stroke()}g.restore()}}
const NOTE_COL=['#e5483f','#f28c28','#f2c21b','#3fae5a','#2fa6d8','#7e57c2','#e35d9c'];
let OPT={char:false,color:true,speed:'mid',mute:false,tr:0};try{Object.assign(OPT,JSON.parse(localStorage.getItem('ma-hatav-beta-opt2')||'{}'))}catch(e){}
function saveOpt(){try{localStorage.setItem('ma-hatav-beta-opt2',JSON.stringify(OPT))}catch(e){}}
function drawNote(n,x,state,alpha,shake){
  const d=n.d,y=yOf(d),rx=gap*.62,ry=gap*.44;x+=shake;
  g.save();g.globalAlpha=alpha;
  g.strokeStyle=P.line;g.lineWidth=Math.max(1.5,gap*.05);
  if(d<=0||d>=12){g.beginPath();g.moveTo(x-rx*1.6,yOf(d<=0?0:12));g.lineTo(x+rx*1.6,yOf(d<=0?0:12));g.stroke()}
  const col=OPT.color?(n.a?P.ink:NOTE_COL[mod(d,7)]):state==='yes'?'#2fa86a':state==='no'?'#e8453c':P.ink;
  if(OPT.color&&state){g.save();g.lineWidth=Math.max(3,gap*.14);g.strokeStyle=state==='yes'?'#2fa86a':'#e8453c';g.beginPath();g.ellipse(x,y,rx*1.45,ry*1.75,-.35,0,7);g.stroke();g.restore()}
  g.fillStyle=col;g.strokeStyle=col;g.lineWidth=Math.max(2,gap*.07);
  const b=n.b||1,base=b>=4?4:b>=2?2:b>=1?1:b>=.5?.5:.25,dotted=Math.abs(b-base*1.5)<.01;
  g.beginPath();g.ellipse(x,y,rx,ry,-.35,0,7);
  if(base>=2){g.save();g.lineWidth=Math.max(3,gap*.19);g.beginPath();g.ellipse(x,y,rx*.9,ry*.82,-.35,0,7);g.stroke();g.restore()}else g.fill();
  if(!n.grp)drawStem(n,x,col);
  if(dotted){g.beginPath();g.arc(x+rx*1.6,y-(d%2?gap*.25:0),gap*.13,0,7);g.fill()}
  if(n.a){g.font=`${gap*1.5}px "Noto Music","Apple Symbols","Segoe UI Symbol",serif`;g.textAlign='center';g.textBaseline='middle';g.fillText(n.a<0?'♭':'♯',x-gap*1.25,y-(n.a<0?gap*.3:0))}
  if(state){g.fillStyle=OPT.color?(state==='yes'?'#2fa86a':'#e8453c'):col;g.font=`800 ${gap*.62}px Rubik,system-ui,sans-serif`;g.textAlign='left';g.textBaseline='middle';g.fillText(nm(n),x+gap*1.3,y)}
  if(n.bar||n.fin){g.globalAlpha=alpha*.8;g.fillStyle=P.line;const lw=Math.max(2,gap*.07),t0=yOf(10),h=yOf(2)-t0;
    if(n.bar)g.fillRect(x-gap*(n.a?2.05:1.1)-lw/2,t0,lw,h);
    if(n.fin){const fx=x+gap*(dotted?2.2:1.6);g.fillRect(fx,t0,lw,h);g.fillRect(fx+lw*2,t0,lw*2.6,h)}}
  g.restore();
}
function draw(){
  if(!BG){BG=document.createElement('canvas');BG.width=cv.width;BG.height=cv.height;const b=BG.getContext('2d'),grd=b.createLinearGradient(0,0,0,BG.height);grd.addColorStop(0,P.s1);grd.addColorStop(1,P.s2);b.fillStyle=grd;b.fillRect(0,0,BG.width,BG.height)}
  g.save();g.setTransform(1,0,0,1,0,0);g.drawImage(BG,0,0);g.restore();
  g.fillStyle=P.cloud;clouds.forEach(c=>{const x=c.x*W,y=c.y*H,s=gap*c.s;g.beginPath();g.arc(x,y,s*1.1,0,7);g.arc(x+s*1.2,y+s*.2,s*.85,0,7);g.arc(x-s*1.1,y+s*.3,s*.75,0,7);g.fill()});
  g.fillStyle=P.deco;g.textAlign='center';g.textBaseline='middle';g.font=`${gap*1.1}px serif`;deco.forEach(d=>{g.save();g.translate(d.x*W,d.y*H);g.scale(d.s,d.s);g.fillText(d.c,0,0);g.restore()});
  const tnow=performance.now()/1000,ddt=Math.min(.1,tnow-(draw.t||tnow));draw.t=tnow;
  if(!song&&!SPB.hidden)SPB.hidden=SHB.hidden=true;
  if(song){drawSongSheet(ddt);parts.forEach(p=>{g.globalAlpha=Math.max(0,Math.min(1,p.life));g.fillStyle=p.c||'#ffc928';g.beginPath();g.arc(p.x,p.y,p.r,0,7);g.fill()});g.globalAlpha=1;drawIntro();return}
  g.strokeStyle=P.line;g.lineWidth=Math.max(1.5,gap*.05);g.globalAlpha=.85;
  for(let k=0;k<5;k++){const y=yOf(2+k*2);g.beginPath();g.moveTo(0,y);g.lineTo(W,y);g.stroke()}
  g.globalAlpha=.9;g.fillStyle=P.line;g.save();g.translate(gap*.45,yOf(4));g.scale(gap/161,-gap/161);g.translate(-120,-190);g.fill(CLEF);g.restore();
  if(song&&song.m){const [a,b]=song.m.split('/');const sp=yOf(2)-yOf(4);g.textAlign='center';g.textBaseline='alphabetic';g.font=`700 ${sp*2.6}px Rubik,system-ui,sans-serif`;
    const k=2*sp/(g.measureText('4').actualBoundingBoxAscent||sp*1.85);g.font=`700 ${sp*2.6*k}px Rubik,system-ui,sans-serif`;
    const tx=gap*4.15;g.fillText(a,tx,yOf(6));g.fillText(b,tx,yOf(2))}
  g.globalAlpha=1;
  const fade=x=>Math.max(0,Math.min(1,(x-charX+gap*7)/(gap*5)));
  old.forEach(n=>drawNote(n,n.x,n.st,fade(n.x),0));
  const cur=active[0];leaving.forEach(c=>drawNote(c,c.x,c.st,Math.max(0,Math.min(1,1-(now-c.rt-.5)/.45)),c.st==='no'&&now-c.rt<.45?Math.sin(now*55)*gap*.08:0));
  const fin=c=>Math.min(1,(now-c.born)/.35);
  active.slice(1).forEach(c=>drawNote(c,c.x,'',fin(c),0));
  if(cur&&cur.arrivedAt&&cur.wait<99){const p=Math.min(1,(now-cur.arrivedAt)/cur.wait),y=yOf(cur.d);
    g.lineWidth=Math.max(3,gap*.12);g.lineCap='round';g.strokeStyle='rgba(255,201,40,.35)';g.beginPath();g.arc(cur.x,y,gap*1.15,0,7);g.stroke();
    g.strokeStyle=p>.7?'#e8453c':'#ffc928';g.beginPath();g.arc(cur.x,y,gap*1.15,-Math.PI/2,-Math.PI/2+Math.PI*2*(1-p));g.stroke();g.lineCap='butt'}
  if(cur)drawNote(cur,cur.x,'',fin(cur),0);
  // stems and beams for joined eighths/sixteenths
  const groups={};[...old,...leaving,...active].forEach(n=>{if(n.grp)(groups[n.grp]=groups[n.grp]||[]).push(n)});
  Object.values(groups).forEach(ns=>{ns.sort((a,b)=>a.x-b.x);
    const al=Math.min(...ns.map(n=>Math.min(fade(n.x),n.answered?1:Math.min(1,(now-n.born)/.35))));
    g.save();g.globalAlpha=al;
    if(ns.length<2){drawStem({...ns[0],grp:0},ns[0].x,P.ink);g.restore();return}
    const up=ns[0].up,rx=gap*.62,ys=ns.map(n=>yOf(n.d)),by=up?Math.min(...ys)-gap*3.1:Math.max(...ys)+gap*3.1,th=gap*.42;
    g.strokeStyle=P.ink;g.fillStyle=P.ink;g.lineWidth=Math.max(2,gap*.07);
    const sxs=ns.map(n=>up?n.x+rx*.92:n.x-rx*.92);
    ns.forEach((n,i)=>{g.beginPath();g.moveTo(sxs[i],ys[i]+(up?-1:1)*gap*.1);g.lineTo(sxs[i],by);g.stroke()});
    const beam=(x1,x2,off)=>{const y0=by+(up?1:-1)*off;g.fillRect(Math.min(x1,x2)-1,up?y0:y0-th,Math.abs(x2-x1)+2,th)};
    beam(sxs[0],sxs[sxs.length-1],0);
    for(let i=0;i<ns.length-1;i++)if(ns[i].b<.5&&ns[i+1].b<.5)beam(sxs[i],sxs[i+1],th*1.6);
    g.restore()});
  let fy=feetY(ch.lane),bob=0;
  if(ch.jump){const p=Math.min(1,(now-ch.jump.t0)/ch.jump.dur);fy=ch.jump.from+(ch.jump.to-ch.jump.from)*ease(p)-Math.sin(Math.PI*p)*gap*ch.jump.h;if(p>=1)ch.jump=null}
  ch.fy=fy;
  let pose=now<ch.poseUntil?ch.pose:(st==='play'&&cur&&cur.x<W?'thinking':'happy');
  if(!still()&&!ch.jump&&(pose==='happy'||pose==='thinking'))bob=-Math.abs(Math.sin(now*(pose==='happy'?7:3.5)))*gap*(pose==='happy'?.16:.06);
  if(cur&&cur.arrivedAt)bob=0;
  const img=OPT.char?IM[pose]:null;
  if(img&&img.complete&&img.naturalWidth){const h=charH,w=h*img.naturalWidth/img.naturalHeight;   // above the staff, over the spot where notes arrive
    g.drawImage(img,charX-w*.45,yOf(12)-gap*.9-h+bob*.5,w,h)}
  parts.forEach(p=>{g.globalAlpha=Math.max(0,Math.min(1,p.life));g.fillStyle=p.c||'#ffc928';g.beginPath();g.arc(p.x,p.y,p.r,0,7);g.fill()});g.globalAlpha=1;
  drawIntro();
}
let lastT=performance.now();
let paused=false,endWait=0;
function frame(t){const dt=Math.min(.05,(t-lastT)/1000);lastT=t;if(!paused&&!menuOpen()){now+=dt;update(dt)}draw();
  const pb=$('pauseBtn'),can=st==='play'&&!firstWait&&!intro,dis=String(!can);   // the button never disappears: pause while playing, play while paused, faded when it can't be used
  if(pb.getAttribute('aria-disabled')!==dis)pb.setAttribute('aria-disabled',dis);if(pb.classList.contains('paused')!==paused){pb.classList.toggle('paused',paused);pb.setAttribute('aria-label',paused?'להמשיך':'הפסקה')}requestAnimationFrame(frame)}
function pauseGame(){if(st!=='play'||paused)return;paused=true;stopSong();hearing=false;setHear(false);$('pauseImg').src=SPR.thinking;$('pause').classList.remove('hide');setTimeout(()=>$('resumeBtn').focus(),200)}
function resumeGame(){if(!paused)return;paused=false;$('pause').classList.add('hide')}
function quitGame(){paused=false;$('pause').classList.add('hide');st='menu';song=null;active=[];leaving=[];old=[];save();resumeText();hud();$('start').classList.remove('hide')}
$('pauseBtn').addEventListener('click',e=>{e.stopPropagation();if(e.currentTarget.getAttribute('aria-disabled')==='true')return;paused?resumeGame():pauseGame()});
$('resumeBtn').addEventListener('click',resumeGame);$('quitBtn').addEventListener('click',quitGame);
document.addEventListener('visibilitychange',()=>{if(document.hidden){pauseGame();if(MIC.live)micOff()}});
if(on('mic'))document.body.classList.add('hasMic');   // one more toolbar button: phones squeeze the buttons a little
$('micBtn').addEventListener('click',e=>{e.stopPropagation();MIC.live?micOff():micOn()});   // leaving the tab pauses the game
ch.fy=feetY(6);
function resumeText(){const ps=pool();const home=EMBED||L>0||PROF.rounds>0;$('followBtn').hidden=!(EMBED&&on('follow'));if(EMBED&&on('follow')&&new URLSearchParams(location.search).has('follow')){$('followBtn').className='go followBtn';$('goBtn').className='ghost followBtn';$('followBtn').after($('goBtn'))}$('start').classList.toggle('home',home);
  $('homeLvl').textContent=EMBED?SONGS[LINKED].t:`רמה ${L+1}`;$('homeSub').textContent=EMBED?SONGS[LINKED].c:`${ps.length} צלילים פתוחים · סבב של 20 תווים`;$('goBtn').textContent=EMBED?`▶ לנגן את ${SONGS[LINKED].t}`:home?'▶ מתחילים':'הבנתי';$('resume').textContent=L>0?`ממשיכים מרמה ${L+1}`:'מתחילים ב־3 צלילים';$('resetBtn').style.display=L>0?'':'none'}
restore();resumeText();paintInsts();
function applyOpt(){document.querySelectorAll('[data-tr]').forEach(b=>{const on=+b.dataset.tr===(OPT.tr||0);b.classList.toggle('on',on);b.setAttribute('aria-pressed',on)});document.querySelectorAll('[data-spd]').forEach(b=>{const on=b.dataset.spd===OPT.speed;b.classList.toggle('on',on);b.setAttribute('aria-pressed',on)});$('optChar').checked=OPT.char;$('optColor').checked=OPT.color;$('kbWrap').classList.toggle('colored',OPT.color);
  keyEls.forEach(el=>{const p=+el.dataset.pc,k=WHITE_PC.indexOf(p);if(k>=0)el.style.setProperty('--nc',NOTE_COL[k])})}
$('optChar').addEventListener('change',e=>{OPT.char=e.target.checked;saveOpt();applyOpt()});
// changing speed mid-game also eases the notes already on the way to the new pace
document.querySelectorAll('[data-spd]').forEach(b=>b.addEventListener('click',e=>{e.stopPropagation();const r=SPD[b.dataset.spd]/spd();OPT.speed=b.dataset.spd;saveOpt();applyOpt();active.forEach(n=>{n.v*=r;if(isFinite(n.wait))n.wait/=r})}));
$('muteBtn').addEventListener('click',e=>{e.stopPropagation();OPT.mute=!OPT.mute;saveOpt();applyMute();if(!OPT.mute)play(72,.6)});applyMute();
$('optColor').addEventListener('change',e=>{OPT.color=e.target.checked;saveOpt();applyOpt()});
document.querySelectorAll('[data-tr]').forEach(b=>b.addEventListener('click',e=>{e.stopPropagation();OPT.tr=+b.dataset.tr;MIC.hist=[];saveOpt();applyOpt()}));
applyOpt();kbInit=true;
// test controls (beta only): jump levels to see openings, songs and the keyboard growing
function dbgShow(){const sl=$('dbgLv');if(sl.options.length!==MAXL+1)sl.innerHTML=[...Array(MAXL+1)].map((_,i)=>`<option value="${i}">רמה ${i+1}</option>`).join('');sl.value=L}
$('dbgLv').addEventListener('click',e=>e.stopPropagation());
$('dbgLv').addEventListener('change',e=>{const to=+e.target.value;if(to<L){L=to;save()}else while(L<to)unlock(true);hud();resumeText();dbgShow();if(!$('songPop').hidden)renderSongs()});
$('dbgUp').addEventListener('click',e=>{e.stopPropagation();if(L<MAXL){closePops();unlock();hud();resumeText()}dbgShow()});
$('dbgDown').addEventListener('click',e=>{e.stopPropagation();if(L>0){L--;save();hud();resumeText()}dbgShow()});
$('dbgAll').addEventListener('click',e=>{e.stopPropagation();while(L<MAXL)unlock(true);hud();resumeText();dbgShow()});
$('dbgReset').addEventListener('click',e=>{e.stopPropagation();L=0;S={};F=.4;save();hud();resumeText();dbgShow()});
$('gearBtn').addEventListener('click',dbgShow);dbgShow();
setInterval(()=>{keyOf(0).classList.toggle('startHint',firstWait)},300);
$('gearBtn').addEventListener('click',e=>{e.stopPropagation();openPop('gearPop','gearBtn')});
// 'החשבון שלי' (switch account, Mali 12.12): drawn the first time the menu opens; signed in → the saved copy is joined when the game opens; new progress from another device shows after a reload (only on the menu, never mid-round)
if(on('account')){$('gearBtn').addEventListener('click',()=>ACCT.mount($('acctBox')));ACCT.auto();ACCT.onChange(()=>{if(st==='menu')location.reload()})}
$('profBtn').addEventListener('click',e=>{e.stopPropagation();openPop('profPop','profBtn')});
$('lbBtn').addEventListener('click',e=>{e.stopPropagation();openPop('lbPop','lbBtn');$('lbBtn').setAttribute('aria-expanded','true');openBoard()});
$('profName').addEventListener('input',e=>{PROF.name=e.target.value.replace(/\s+/g,' ').trimStart();saveProf();paintProfBtn();paintAvatar()});
$('avPick').addEventListener('click',e=>{const b=e.target.closest('[data-av]');if(!b)return;e.stopPropagation();PROF.av=+b.dataset.av;saveProf();paintAvatar();paintProfBtn()});
$('profClose').addEventListener('click',e=>{e.stopPropagation();closePops()});
$('profPop').addEventListener('pointerdown',e=>{if(e.target===e.currentTarget)closePops()});
$('achAll').addEventListener('click',e=>{e.stopPropagation();const a=$('profAch').classList.toggle('all');e.currentTarget.textContent=a?'פחות':'לכל ההישגים'});
$('profEdit').addEventListener('click',e=>{e.stopPropagation();const o=$('profFields').hidden;$('profFields').hidden=!o;$('profEdit').setAttribute('aria-expanded',o);if(o)$('profName').focus()});
$('profMail').addEventListener('input',e=>{PROF.mail=e.target.value.trim();saveProf()});
for(const id of['profName','profMail'])$(id).addEventListener('keydown',e=>{if(e.key==='Enter')e.target.blur()});
paintProfBtn();
$('songBtn').addEventListener('click',e=>{e.stopPropagation();openPop('songPop','songBtn')});
if(LINKED>=0&&!EMBED)setTimeout(()=>{openPop('songPop','songBtn');const el=$('songList').children[LINKED];if(el)el.scrollIntoView({block:'center'})},700);
document.addEventListener('pointerdown',e=>{if(!e.target.closest('.gearPop,.gear,#otherSong'))closePops()});
$('startImg').src=SPR.hiding;hud();requestAnimationFrame(frame);
}
