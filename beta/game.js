{
// feature switches: everything is on in the beta. A feature still being worked on is listed in dev/features.json,
// and the main build turns it off there until Mali approves it. In code: if(on(NAME)){...}; on HTML elements: the attribute data-feature=NAME
const FEAT={};const on=f=>FEAT[f]!==false;
const IMGDIR='../img/',SPR={};['happy','idea','confused','hiding','thinking','sad'].forEach(k=>SPR[k]=IMGDIR+'note-'+k+'.webp');SPR.hiding=document.getElementById('startImg').src;
// the piano starts downloading right away, in the background, so it's ready by the first key
const PIANO_P=fetch('../sounds/piano.json').then(r=>{if(!r.ok)throw 0;return r.json()});PIANO_P.catch(()=>{});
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
const INSTS=[['piano','פסנתר'],['xylophone','קסילופון'],['marimba','מרימבה'],['vibraphone','ויברפון'],['celesta','צ׳לסטה'],['harp','נבל'],['accordion','אקורדיון'],['music-box','תיבת נגינה'],['guitar','גיטרה'],['flute','חליל'],['violin','כינור']];
const SUSTAIN={accordion:1,flute:1,violin:1},LOUD={};
let AC=null,BUFS={},inst='piano',loading={};
try{const v=localStorage.getItem('ma-hatav-beta-inst');if(INSTS.some(x=>x[0]===v))inst=v}catch(e){}
function ac(){try{if(!AC){AC=new(window.AudioContext||window.webkitAudioContext)();loadInst('piano');if(inst!=='piano')loadInst(inst)}if(AC.state==='suspended')AC.resume()}catch(e){}return AC}
function decodeAll(name,list){const arr=BUFS[name]=[];return Promise.all(list.map((u,k)=>new Promise(ok=>{try{const b=atob(u.includes(',')?u.split(',')[1]:u),a=new Uint8Array(b.length);
  for(let j=0;j<b.length;j++)a[j]=b.charCodeAt(j);AC.decodeAudioData(a.buffer,buf=>{arr[k]=buf;ok()},()=>ok())}catch(e){ok()}})))}
function loadInst(name){if(loading[name])return loading[name];
  loading[name]=name==='piano'?PIANO_P.then(l=>decodeAll('piano',l)).catch(()=>{delete loading[name];throw 0}):fetch('../sounds/'+name+'.json').then(r=>{if(!r.ok)throw 0;return r.json()}).then(l=>decodeAll(name,l)).catch(()=>{delete loading[name];throw 0});
  return loading[name]}
let MASTER=null;function master(a){if(!MASTER){MASTER=a.createGain();MASTER.gain.value=OPT.mute?0:1;MASTER.connect(a.destination)}return MASTER}
function applyMute(){const b=$('muteBtn');b.classList.toggle('muted',!!OPT.mute);b.setAttribute('aria-pressed',!!OPT.mute);b.setAttribute('aria-label',OPT.mute?'צליל: כבוי':'צליל: פועל');
  if(MASTER&&AC)MASTER.gain.setTargetAtTime(OPT.mute?0:1,AC.currentTime,.05)}
function play(m,vol=.9,delay=0){const a=ac();if(!a)return;const t=a.currentTime+delay,gn=a.createGain();gn.connect(master(a));
  const b=(BUFS[inst]&&BUFS[inst][m-60])||(BUFS.piano&&BUFS.piano[m-60]);const sus=b&&BUFS[inst]&&BUFS[inst][m-60]&&SUSTAIN[inst];
  if(b){const s=a.createBufferSource();s.buffer=b;s.connect(gn);const lo=(BUFS[inst]&&b===BUFS[inst][m-60]&&LOUD[inst])||1;gn.gain.setValueAtTime(vol*lo*(sus?.8:1),t);gn.gain.setTargetAtTime(0,t+(sus?.7:1.1),sus?.15:.25);s.start(t);s.stop(t+2.4);return s}
  gn.gain.setValueAtTime(0,t);gn.gain.linearRampToValueAtTime(.25*vol,t+.02);gn.gain.exponentialRampToValueAtTime(.0008,t+1.4);
  const o=a.createOscillator();o.type='sine';o.frequency.value=440*2**((m-69)/12);o.connect(gn);o.start(t);o.stop(t+1.5);return o}
function paintInsts(){document.querySelectorAll('.insts:not(.speeds)').forEach(box=>{box.innerHTML=INSTS.map(([k,n],i)=>`<button type="button" data-inst="${k}" class="${k===inst?'on':''}" aria-pressed="${k===inst}">${n}</button>`).join('')})}
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-inst]');if(!b)return;const k=b.dataset.inst;ac();
  inst=k;try{localStorage.setItem('ma-hatav-beta-inst',k)}catch(err){}paintInsts();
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
SONGS.forEach(s=>s.notes=s.n.split(',').map(x=>{const [nt,b,r]=x.trim().split(' ');const m=/^([A-G])([#b]?)(\d)$/.exec(nt);
  return {d:LET[m[1]]+7*(+m[3]-4),a:m[2]==='#'?1:m[2]==='b'?-1:0,b:+b,r:r?+r.slice(1):0}}));   // r = rest after the note, in beats
// beam groups: eighths and sixteenths that sit inside the same beat are joined
let grpId=0;
SONGS.forEach(s=>{let pos=0,cur=null;const close=()=>{if(cur&&cur.length>1){const id=++grpId,up=cur.reduce((a,n)=>a+n.d,0)/cur.length<6;cur.forEach(n=>{n.grp=id;n.up=up})}cur=null};
  s.notes.forEach(n=>{const beat=Math.floor(pos+1e-6),inBeat=n.b<1&&Math.floor(pos+n.b-1e-6)===beat;
    if(inBeat){if(cur&&cur.beat===beat)cur.push(n);else{close();cur=[n];cur.beat=beat}}else close();pos+=n.b;if(n.r)close();pos+=n.r});close()});
// bar lines: a note that starts a new bar gets one before it; the last note gets the closing double line
SONGS.forEach(s=>{let pos=0;s.notes.forEach((n,i)=>{const r=(pos-s.pk)/s.bar;n.bar=pos>1e-6&&pos>=s.pk-1e-6&&Math.abs(r-Math.round(r))<1e-6;pos+=n.b+n.r});s.notes[s.notes.length-1].fin=true});
// key signature: ks = -1 one flat (סי♭), +1 one sharp (פה♯) … ; a note whose sharp/flat is already in it shows no sign
const KS_FLAT=[6,9,5,8,4,7,3],KS_SHARP=[10,7,11,8,5,9,6];   // staff steps on the treble staff, in the order they are written
const ksAcc=(s,d)=>{const k=s.ks||0,l=mod(d,7);return k<0&&KS_FLAT.slice(0,-k).some(x=>mod(x,7)===l)?-1:k>0&&KS_SHARP.slice(0,k).some(x=>mod(x,7)===l)?1:0};
SONGS.forEach(s=>s.notes.forEach(n=>{const k=ksAcc(s,n.d);n.sa=n.a===k?null:n.a}));   // sa = sign to draw (0 = natural ♮)
const accSign=a=>a<0?'♭':a>0?'♯':'♮';
let song=null,songPos=0;
const roundLen=()=>song?song.notes.length:TOTAL;
const SPD={slow:.7,mid:1,fast:1.4},spd=()=>SPD[OPT.speed]||1;   // speed chosen in the gear menu, on top of the adaptive pace
const wide=()=>1+Math.min(.35,Math.max(0,(W-700)/1200));   // on a wide screen the notes cover more ground, so they get more time
const travel=()=>(song?7.5:9-3.5*F)*wide()/spd();                      // seconds to cross; faster as fluency grows
const waitT=()=>(song?5:4.6-2*F)/spd();                     // thinking time once the note stops
const maxOnScreen=()=>song?(F<.6?1:2):F<.65?1:F<.85?2:3;       // more notes in a row when answers are good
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
  let h=`<div class="slot${enter?' enter':''}"><button class="key" data-pc="${WHITE_PC[k]}" data-oct="${q}" data-i="${i}" aria-label="${NAMES[k]}">${NAMES[k]}<small>${'CDEFGAB'[k]}${q?'':`<span class="only-desk"> · ${k+1}</span>`}</small></button>`;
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
  if(intro.phase===1&&t>1.85){intro.phase=2;play(midi(n),.85)}
  if(intro.phase===2&&t>3.3){intro.phase=3;kbHold=false;hud()}
  if(intro.phase===3&&t>4.7){intro.phase=4;introKeys().forEach(k=>k.classList.add('startHint'));
    setCard('צליל חדש: '+longName(n),whereText(n),`לחצו על <b>${nm(n)}</b> כדי להמשיך`)}
  if(intro.out&&now-intro.out>.45){const dt=now-intro.t0;active.forEach(c=>{if(c.arrivedAt)c.arrivedAt+=dt;c.born+=dt});pauseUntil=now+.6;intro=null}}
function introKey(p,o){const n=intro.n,el=o==null?null:keyEls.find(e=>+e.dataset.pc===p&&(+e.dataset.oct||0)===o);
  const right=el&&EXACT?keyMidi(el)===midi(n):p===pc(n);
  if(intro.phase<4||!right||intro.out){play(el?keyMidi(el):60+p,.6);return}
  play(midi(n),.9);introKeys().forEach(k=>{k.classList.remove('startHint');flashEl(k,'ok')});learn(n,true,true);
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
function answer(p,o){
  if(intro){introKey(p,o);return}
  const pressed=o==null?null:keyEls.find(el=>+el.dataset.pc===p&&(+el.dataset.oct||0)===o);
  if(pressed?pressed.classList.contains('dim'):keysOf(p).every(el=>el.classList.contains('dim'))){if(pressed){pressed.classList.remove('nope');void pressed.offsetWidth;pressed.classList.add('nope')}nope(p);return}
  if(st!=='play'||!active.length)return;const c=active[0];
  const pm=pressed?keyMidi(pressed):60+p,right=pressed&&EXACT?pm===midi(c):p===pc(c);
  const target=EXACT?keyAt(midi(c)):null,okFlash=()=>target?flashEl(target,'ok'):flash(pc(c),'ok');
  if(firstWait){if(!right){play(pm,.6);return}firstWait=false;$('readyHint').classList.remove('on');pauseUntil=now+.6}   // before the start, other keys only sound
  finish(c);
  const quick=!c.arrivedAt||now-c.arrivedAt<c.wait*.35;sinceUnlock++;
  if(song){if(right){SV.run++;if(SV.run>=4){SV.run=0;if(SV.stars<5){SV.stars++;SV.starT=now;SV.starUp=1}}}else{SV.run=0;if(SV.stars>0){SV.stars--;SV.starT=now;SV.starUp=0}}}
  if(right){c.st='yes';score++;hot=quick?hot+1:0;learn(c,true,quick);play(midi(c));okFlash();jumpTo(c.d);
    if(!song&&done<roundLen()-3&&readyForNew()){hot=0;unlock()}
    if(!song&&!pendingIntro&&!active.length&&done<roundLen())spawn()}
  else{c.st='no';hot=0;learn(c,false);play(pm,.7);pressed?flashEl(pressed,'bad'):flash(p,'bad');setTimeout(okFlash,450);play(midi(c),.85,.55);setPose('sad',1.6);pauseUntil=Math.max(pauseUntil,now+1.2)}
  save();hud();
}
function miss(){const c=active[0];finish(c);c.st='no';hot=0;learn(c,false);play(midi(c),.85);const tk=EXACT?keyAt(midi(c)):null;tk?flashEl(tk,'ok'):flash(pc(c),'ok');setPose('confused',1.6);pauseUntil=Math.max(pauseUntil,now+1.2);save();hud()}
function burst(x,y){for(let i=0;i<18;i++){const a=Math.random()*Math.PI*2,v=gap*(2+Math.random()*4);parts.push({x,y,vx:Math.cos(a)*v,vy:Math.sin(a)*v-gap*3,life:1,r:gap*(.08+Math.random()*.1)})}}

// ---------- hall of fame (Supabase) ----------
// fill these two after creating the Supabase project; while empty, the hall of fame stays hidden
const SB_URL='https://orxehylrjaegqfxiurzd.supabase.co',SB_KEY='sb_publishable_-zf5H0Z4Gzu2qb8bM8q5qw_B8cmSLuo';
// the hall of fame runs on the real site (GitHub Pages); inside Claude's preview the database is unreachable
const IS_BETA=/\/beta\//.test(location.pathname),HOF_ON=SB_URL.startsWith('https://')&&SB_KEY.length>20&&/github\.io$|^localhost$|^$/.test(location.hostname);
const AVATARS=['🎵','🎹','🎻','🎺','🥁','🎸','🎷','🦄','🐱','🚀'];
const BAD=['זונה','שרמוטה','מניאק','חרא','זין','כוס','fuck','shit','bitch','dick','sex'];
let sb=null,me=null,myAvatar=AVATARS[0];
function loadSB(){return new Promise((ok,no)=>{if(window.supabase)return ok();const s=document.createElement('script');
  s.src='https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.119.0/dist/umd/supabase.js';s.onload=ok;s.onerror=no;document.head.appendChild(s)})}
async function client(){if(sb)return sb;await loadSB();sb=window.supabase.createClient(SB_URL,SB_KEY,{auth:{persistSession:true,storageKey:'ma-hatav-auth'}});return sb}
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
  const ksw=Math.abs(s.ks||0)*1.1,m=1.2,head0=8.8+ksw,head=5.6+ksw,room0=wsp-2*m-head0,avg=bars.reduce((a,b)=>a+bw(b),0)/bars.length;
  const per=Math.max(1,Math.min(4,Math.floor(room0/(avg*.62)))),lines=Math.ceil(bars.length/per),sys=[];let at=0;
  for(let l=0;l<lines;l++){const n=Math.floor(bars.length/lines)+(l<bars.length%lines?1:0),bs=bars.slice(at,at+n);at+=n;
    const h=l?head:head0,room=wsp-2*m-h,need=bs.reduce((a,b)=>a+bw(b),0),k=Math.min(1.7,room/need);
    let x=m+h;const notes=[],lines2=[];
    bs.forEach(b=>{x+=.6*k;b.forEach(i=>{const w=nw(i)*k,r=s.notes[i].r?2.6*k:0;notes.push({i,x:x+(w-r)*.32,rx:r?x+w-r*.55:0});x+=w});x+=.6*k;lines2.push(x)});
    sys.push({notes,bars:lines2,end:x,first:l===0,fin:at>=bars.length})}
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
    const ksw=Math.abs(s.ks||0)*1.1;
    if(s.ks){g.font=`${sg*1.6}px "Noto Music","Apple Symbols","Segoe UI Symbol",serif`;g.textAlign='center';g.textBaseline='middle';g.fillStyle=ink;
      (s.ks<0?KS_FLAT:KS_SHARP).slice(0,Math.abs(s.ks)).forEach((d,i)=>g.fillText(s.ks<0?'♭':'♯',X(lay.m)+sg*(3.9+i*1.1),yD(d)-(s.ks<0?sg*.3:0)))}
    if(sy.first&&s.m){const [p,q]=s.m.split('/');g.textAlign='center';g.textBaseline='alphabetic';g.font=`700 ${sg*2.6}px Rubik,system-ui,sans-serif`;
      const k=2*sg/(g.measureText('4').actualBoundingBoxAscent||sg*1.85);g.font=`700 ${sg*2.6*k}px Rubik,system-ui,sans-serif`;g.fillText(p,X(lay.m)+sg*(4.6+ksw),yD(6));g.fillText(q,X(lay.m)+sg*(4.6+ksw),yb)}
    const lw=Math.max(1.5,sg*.1);
    sy.bars.forEach((bx,k)=>{if(sy.fin&&k===sy.bars.length-1){g.fillRect(X(bx)-sg*.55,y0,lw,4*sg);g.fillRect(X(bx)-sg*.2,y0,lw*2.8,4*sg)}else g.fillRect(X(bx)-lw/2,y0,lw,4*sg)});
    // marker on the note to read (or the note now sounding)
    const mark=sy.notes.find(p=>p.i===cur);
    if(mark&&st==='play'||mark&&pk>=0){const mx=X(mark.x),pul=pk>=0?0:Math.sin(now*4)*.5+.5;
      g.fillStyle=pk>=0?'rgba(47,166,216,.2)':`rgba(255,201,40,${.28+.12*pul})`;
      const rr=sg*.9,x1=mx-sg*1.5,w1=sg*3,t1=y0-sg*2.6,h1=4*sg+sg*5.6;g.beginPath();g.roundRect?g.roundRect(x1,t1,w1,h1,rr):g.rect(x1,t1,w1,h1);g.fill();
      g.fillStyle=pk>=0?'#2fa6d8':'#f2b705';g.beginPath();g.moveTo(mx-sg*.6,t1-sg*.1);g.lineTo(mx+sg*.6,t1-sg*.1);g.lineTo(mx,t1+sg*.75);g.closePath();g.fill()}
    sy.notes.forEach(p=>{if(!p.rx)return;const n=s.notes[p.i],x=X(p.rx),c=y0+2*sg;g.save();g.strokeStyle=ink;g.fillStyle=ink;g.lineCap='round';g.lineJoin='round';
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
      if(n.sa!=null){g.font=`${sg*1.6}px "Noto Music","Apple Symbols","Segoe UI Symbol",serif`;g.textAlign='center';g.textBaseline='middle';g.fillStyle=ink;g.fillText(accSign(n.sa),hx-sg*1.25,y-(n.sa<0?sg*.3:0))}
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
      if(gr.length>1)bm(sx[0],sx[sx.length-1],0);for(let i=0;i<gr.length-1;i++)if(gr[i].base<.5&&gr[i+1].base<.5)bm(sx[i],sx[i+1],th*1.6)});
    g.restore()});
}

let songSrc=[],previewT=0,previewing=-1;
function stopSong(){PL=null;songSrc.forEach(s=>{try{s.stop()}catch(e){}});songSrc=[];clearTimeout(previewT);previewing=-1}
function playSong(s){stopSong();const beat=60/s.bpm;let t0=.15;PL={s,t0:performance.now()/1000+.15,at:[],end:0};s.notes.forEach(n=>{PL.at.push(t0-.15);const src=play(midi(n),.85,t0);if(src)songSrc.push(src);t0+=(n.b+n.r)*beat});PL.end=t0-.15;return t0}
// a song is open when every note's line/space is open and its sharp/flat (by sound) is open too
function openWith(lv,n){const ps=ITEMS.slice(0,3+lv);return ps.some(p=>!p.a&&p.d===n.d)&&(!n.a||ps.some(p=>p.a&&pc(p)===pc(n)))}
SONGS.forEach(s=>{s.need=MAXL+1;for(let lv=0;lv<=MAXL;lv++)if(s.notes.every(n=>openWith(lv,n))){s.need=lv;break}});
SONGS.sort((a,b)=>a.need-b.need);
// a link from a song's own web page (?song=maoz-tzur) opens the songs list on that song, playable even before its level
const LINKED=on('songlink')?SONGS.findIndex(s=>s.id===new URLSearchParams(location.search).get('song')):-1;
// inside a song's web page (?song=…&embed=1) the start button plays that song right away
const EMBED=LINKED>=0&&new URLSearchParams(location.search).has('embed');
// the song pages generator (dev/song_pages.py) reads the songs and draws their sheets through this
window.tavli={songs:SONGS,sheet:s=>sheetSVG(s)};
const SPB=$('sheetPrint'),SHB=$('sheetHear');
const setHear=on=>{SHB.innerHTML=on?'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" aria-hidden="true"><rect x="5" y="5" width="14" height="14" rx="2.5" fill="currentColor"/></svg><span>עצירה</span>':'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 15v-3a8 8 0 0 1 16 0v3"/><rect x="3" y="14" width="4.5" height="7" rx="1.5" fill="currentColor"/><rect x="16.5" y="14" width="4.5" height="7" rx="1.5" fill="currentColor"/></svg><span>האזנה</span>';SHB.setAttribute('aria-label',on?'לעצור את השיר':'להאזין לשיר')};
const printSvg='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 9V3h12v6"/><path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/><rect x="6" y="14" width="12" height="8" rx="1"/></svg>';
const lockSvg='<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2"><rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/></svg>';
const playSvg='<svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor"><path d="M8 5v14l11-7z"/></svg>',stopSvg='<svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor"><rect x="6" y="6" width="12" height="12" rx="2"/></svg>';
function renderSongs(){$('songList').innerHTML=SONGS.map((s,i)=>{const open=L>=s.need||i===LINKED;
  return `<li class="${open?'':'locked'}${i===LINKED?' linked':''}"><button type="button" class="hear" data-hear="${i}" aria-label="להאזין ל${s.t}">${previewing===i?stopSvg:playSvg}</button>`+
  `<button type="button" class="pick" data-song="${i}" ${open?'':'disabled'}><span>${s.t}<small>${s.c}</small></span>${open?'':`<em>${lockSvg} רמה ${s.need+1}</em>`}</button></li>`}).join('')}
// ---------- printable sheet (beta) ----------
// draws the whole song as printed music (SVG) on a branded A4 page in a new tab, ready to print or save as PDF
const CLEF_D=`M434 2Q464 -103 464 -170Q464 -223 427.0 -257.0Q390 -291 337 -291Q287 -291 250.0 -261.5Q213 -232 213 -190Q213 -160 233.5 -133.5Q254 -107 283.5 -107.0Q313 -107 331.5 -128.5Q350 -150 350 -178Q350 -240 280 -240Q298 -268 338 -268Q353 -268 368.5 -263.5Q384 -259 401.0 -248.0Q418 -237 428.5 -213.5Q439 -190 439 -157Q439 -136 411 -6Q389 -12 356 -12Q259 -12 189.5 60.0Q120 132 120 232Q120 267 131.5 303.0Q143 339 157.5 366.5Q172 394 200.5 428.5Q229 463 248.5 483.5Q268 504 303 539Q280 621 280 689Q280 779 313.0 839.5Q346 900 379 900Q389 900 401.5 887.0Q414 874 426.0 851.0Q438 828 446.5 790.5Q455 753 455 710Q455 551 342 447L368 329Q384 332 397 332Q458 332 500.0 282.5Q542 233 542 162Q542 44 434 2ZM426 746Q426 801 394 801Q358 801 333.0 748.0Q308 695 308 630Q308 588 321 557Q359 580 392.5 639.5Q426 699 426 746ZM498 128Q498 183 466.0 216.0Q434 249 383 249L428 23Q498 52 498 128ZM407 17 361 247Q334 241 311.5 214.0Q289 187 289 158Q289 143 295.0 128.5Q301 114 309.5 104.0Q318 94 327.0 86.0Q336 78 342.0 74.5Q348 71 348 71L340 66Q307 75 277.5 106.0Q248 137 248 184Q248 231 277.5 270.5Q307 310 343 323L325 430Q168 299 168 177Q168 104 223.0 55.0Q278 6 348 6Q365 6 407 17Z`;
function sheetSVG(s){
  const S=10,W=520,L0=8,top=34,sysH=118;           // S = space between staff lines
  const bars=[];s.notes.forEach(n=>{if(n.bar||!bars.length)bars.push([]);bars[bars.length-1].push(n)});
  const nw=n=>29+14*Math.sqrt(Math.min(n.b,4))+(n.r?26:0);          // room a note takes, by its length
  const bw=b=>b.reduce((c,n)=>c+nw(n),0)+10,sys=[];   // as many bars on a line as fit without squeezing the notes
  for(let i=0;i<bars.length;i+=4)sys.push(bars.slice(i,i+4));   // four bars on a line, like a printed songbook   // lines share the bars evenly
  let o='';const ln=(x1,y1,x2,y2,w=1)=>o+=`<line x1="${x1.toFixed(1)}" y1="${y1.toFixed(1)}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}" stroke="#1f2340" stroke-width="${w}"/>`;
  const parts=[];
  sys.forEach((bs,si)=>{o='';
    const y0=top,yb=y0+4*S,yD=d=>yb-(d-2)*S/2;       // yb = bottom line (מי)
    const ksw=Math.abs(s.ks||0)*10,head=(si===0?78:54)+ksw,x0=L0,x1=W-L0;
    const staff=[];
    o+=`<path d="${CLEF_D}" fill="#1f2340" transform="translate(${x0+4.5},${yD(4)}) scale(${S/161},${-S/161}) translate(-120,-190)"/>`;
    if(s.ks)(s.ks<0?KS_FLAT:KS_SHARP).slice(0,Math.abs(s.ks)).forEach((d,i)=>o+=`<text x="${x0+41+i*10}" y="${yD(d)+(s.ks<0?2:5)}" font-size="17" text-anchor="middle" font-family="'Noto Music','Segoe UI Symbol','Apple Symbols',serif">${s.ks<0?'♭':'♯'}</text>`);
    if(si===0){const [a,b]=s.m.split('/');o+=`<g font-size="${S*2.2}" font-weight="500" text-anchor="middle" fill="#1f2340"><text x="${x0+52+ksw}" y="${yD(6)-1}">${a}</text><text x="${x0+52+ksw}" y="${yb-1}">${b}</text></g>`}
    const last=si===sys.length-1,need=bs.reduce((a,b)=>a+b.reduce((c,n)=>c+nw(n),0),0)+bs.length*10;
    const room=x1-x0-head-8,k=last&&need<room*.7?1.15:room/need;   // a short last line keeps natural spacing
    let x=x0+head;const placed=[];
    bs.forEach((bar,bi)=>{x+=5*k;bar.forEach(n=>{const w=nw(n)*k,r=n.r?26*k:0;placed.push({n,x:x+(w-r)*.35,y:yD(n.d),rx:r?x+w-r*.55:0});x+=w});x+=5*k;
      if(bar[bar.length-1].fin){ln(x-4,y0,x-4,yb,1.3);ln(x+.5,y0,x+.5,yb,4);x+=2.5}else ln(x,y0,x,yb,1.3)});
    for(let q=0;q<5;q++)ln(x0,y0+q*S,Math.min(x,x1),y0+q*S,1);   // the staff ends at the last bar line
    // notes
    const groups={};
    placed.forEach(p=>{if(!p.rx)return;const x=p.rx,c=y0+2*S;
      o+=p.n.r>=1?`<path d="M${x-2.5} ${c-15} L${x+3.5} ${c-7.5} L${x-2.5} ${c} L${x+3.5} ${c+7} Q${x-6} ${c+5.5} ${x+.5} ${c+14.5}" fill="none" stroke="#1f2340" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>`
        :`<circle cx="${x-2}" cy="${c-4}" r="2.5" fill="#1f2340"/><path d="M${x-2} ${c-2} Q${x+2} ${c-1} ${x+4} ${c-6} L${x-1} ${c+10}" fill="none" stroke="#1f2340" stroke-width="1.4"/>`});
    placed.forEach(p=>{const {n,x,y}=p,b=n.b,base=b>=4?4:b>=2?2:b>=1?1:b>=.5?.5:.25,dot=Math.abs(b-base*1.5)<.01;
      for(let d=0;d>=n.d;d-=2)ln(x-10,yD(d),x+10,yD(d),1.2);for(let d=12;d<=n.d;d+=2)ln(x-10,yD(d),x+10,yD(d),1.2);
      const col=n.a?'#1f2340':NOTE_COL[mod(n.d,7)];
      o+=base>=2?`<ellipse cx="${x}" cy="${y}" rx="5.6" ry="3.6" transform="rotate(-20 ${x} ${y})" fill="#fff" stroke="${col}" stroke-width="2.4"/>`
                :`<ellipse cx="${x}" cy="${y}" rx="6.2" ry="4.4" transform="rotate(-20 ${x} ${y})" fill="${col}"/>`;
      if(dot)o+=`<circle cx="${x+10}" cy="${y-(n.d%2?0:S/2)}" r="1.7" fill="#1f2340"/>`;
      if(n.sa!=null)o+=`<text x="${x-12}" y="${y+(n.sa<0?2:5)}" font-size="17" text-anchor="middle" font-family="'Noto Music','Segoe UI Symbol','Apple Symbols',serif">${accSign(n.sa)}</text>`;
      o+=`<text x="${x}" y="${yb+28}" font-size="10.5" font-weight="700" text-anchor="middle" fill="${col}">${nm(n)}</text>`;
      if(base>=4)return;
      if(n.grp){(groups[n.grp]=groups[n.grp]||[]).push({...p,base});return}
      const up=n.d<6,sx=up?x+5.6:x-5.6,ey=up?y-35:y+35;ln(sx,y,sx,ey,1.4);
      const fl=base===.5?1:base===.25?2:0,dr=up?1:-1;
      for(let f=0;f<fl;f++){const fy=ey+dr*f*6;o+=`<path d="M${sx} ${fy} c1 ${dr*5} 9 ${dr*7} 6 ${dr*15}" fill="none" stroke="#1f2340" stroke-width="2"/>`}});
    Object.values(groups).forEach(g2=>{const up=g2[0].n.up,ys=g2.map(p=>p.y),by=up?Math.min(...ys)-32:Math.max(...ys)+32;
      const sx=g2.map(p=>up?p.x+5.6:p.x-5.6);g2.forEach((p,i)=>ln(sx[i],p.y,sx[i],by,1.4));
      const bm=(a,b,off)=>o+=`<rect x="${Math.min(a,b)-.7}" y="${up?by+off:by-off-4}" width="${Math.abs(b-a)+1.4}" height="4" fill="#1f2340"/>`;
      if(g2.length>1)bm(sx[0],sx[sx.length-1],0);for(let i=0;i<g2.length-1;i++)if(g2[i].base<.5&&g2[i+1].base<.5)bm(sx[i],sx[i+1],6.5)});
    parts.push(o)});
  return parts.map(p=>`<div class="sys"><svg xmlns="http://www.w3.org/2000/svg" viewBox="0 6 ${W} ${sysH}" width="100%" style="display:block;direction:ltr;font-family:Rubik,system-ui,sans-serif;color:#1f2340">${p}</svg></div>`).join('')}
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
.bar{position:sticky;top:0;display:flex;gap:8px;justify-content:center;padding:10px;background:#1f2340}.bar button{font:700 16px Rubik,sans-serif;border:0;border-radius:999px;padding:10px 22px;background:#ffc928;color:#1f2340;cursor:pointer}
@media print{body{background:#fff}.bar{display:none}.page{margin:0;padding:0;box-shadow:none;min-height:auto;max-width:none}.sys,.foot{break-inside:avoid;page-break-inside:avoid}h1,.sub,.brand{break-after:avoid;page-break-after:avoid}.music{flex:none}}</style></head><body>
<div class="bar"><button onclick="print()">הדפסה / שמירה כ־PDF</button></div>
<div class="page"><div class="brand"><img src="${base}logo-clef.png" alt=""><b>תו-לי<small style="display:block;font:600 12px Rubik,sans-serif;opacity:.6;margin-top:3px">רה דיאז – מדברים מוזיקה</small></b><span>${site}</span></div>
<h1>${s.t}</h1><p class="sub">${s.c} · משקל ${s.m}</p><div class="music">${sheetSVG(s)}</div>
<div class="foot"><div>תו-לי · רה דיאז – מדברים מוזיקה</div><span>${site}</span></div></div></body></html>`);
  w.document.close()}
function startSong(s){ac();closePops();firstWait=false;$('readyHint').classList.remove('on');stopSong();song=s;songBeginView();songPos=0;nextSpawnAt=0;score=0;done=0;hot=0;active=[];leaving=[];old=[];last=null;pauseUntil=now+.9;ch.jump=null;sel=-1;showSel();st='play';
  $('start').classList.add('hide');$('end').classList.add('hide');hud()}
function songEnd(){stopSong();hearing=false;setHear(false);st='end';save();hud();const s=song,len=.5;setPose('happy',2);$('fill').style.width='100%';
  const sk=SV.stars;setTimeout(()=>{$('stars').innerHTML=`<div class="songDone" aria-hidden="true">✓</div>`+[0,1,2,3,4].map(i=>`<span class="${i<sk?'on':''}">★</span>`).join('');$('endImg').src=SPR.happy;$('endTitle').textContent=`הגעת לסוף ${s.t}!`;
    $('endTxt').textContent=`${sk===5?'כל חמשת הכוכבים!':sk+' כוכבים מתוך 5'} · ${score} מתוך ${s.notes.length} תווים נכונים`;$('songEndBtns').hidden=false;$('hofBox').hidden=true;
    $('end').classList.remove('hide')},len*1000+300)}
renderSongs();
$('songList').addEventListener('click',e=>{
  const h=e.target.closest('[data-hear]');
  if(h){ac();const i=+h.dataset.hear;if(previewing===i){stopSong();renderSongs();return}const len=playSong(SONGS[i]);previewing=i;renderSongs();previewT=setTimeout(()=>{previewing=-1;renderSongs()},len*1000+400);return}
  const b=e.target.closest('[data-song]');if(b&&!b.disabled){stopSong();startSong(SONGS[+b.dataset.song])}});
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
$('goBtn').addEventListener('click',()=>EMBED?startSong(SONGS[LINKED]):toReady());$('howBtn').addEventListener('click',()=>{$('start').classList.remove('home');$('goBtn').textContent='הבנתי'});$('resetBtn').addEventListener('click',()=>{L=0;S={};F=.4;save();resumeText();toReady()});$('endTitle').after($('stars'));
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
let OPT={char:false,color:true,speed:'mid',mute:false};try{Object.assign(OPT,JSON.parse(localStorage.getItem('ma-hatav-beta-opt2')||'{}'))}catch(e){}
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
document.addEventListener('visibilitychange',()=>{if(document.hidden)pauseGame()});   // leaving the tab pauses the game
ch.fy=feetY(6);
function resumeText(){const ps=pool();const home=EMBED||L>0||PROF.rounds>0;$('start').classList.toggle('home',home);
  $('homeLvl').textContent=EMBED?SONGS[LINKED].t:`רמה ${L+1}`;$('homeSub').textContent=EMBED?SONGS[LINKED].c:`${ps.length} צלילים פתוחים · סבב של 20 תווים`;$('goBtn').textContent=EMBED?`▶ לנגן את ${SONGS[LINKED].t}`:home?'▶ מתחילים':'הבנתי';$('resume').textContent=L>0?`ממשיכים מרמה ${L+1}`:'מתחילים ב־3 צלילים';$('resetBtn').style.display=L>0?'':'none'}
restore();resumeText();paintInsts();
function applyOpt(){document.querySelectorAll('[data-spd]').forEach(b=>{const on=b.dataset.spd===OPT.speed;b.classList.toggle('on',on);b.setAttribute('aria-pressed',on)});$('optChar').checked=OPT.char;$('optColor').checked=OPT.color;$('kbWrap').classList.toggle('colored',OPT.color);
  keyEls.forEach(el=>{const p=+el.dataset.pc,k=WHITE_PC.indexOf(p);if(k>=0)el.style.setProperty('--nc',NOTE_COL[k])})}
$('optChar').addEventListener('change',e=>{OPT.char=e.target.checked;saveOpt();applyOpt()});
// changing speed mid-game also eases the notes already on the way to the new pace
document.querySelectorAll('[data-spd]').forEach(b=>b.addEventListener('click',e=>{e.stopPropagation();const r=SPD[b.dataset.spd]/spd();OPT.speed=b.dataset.spd;saveOpt();applyOpt();active.forEach(n=>{n.v*=r;if(isFinite(n.wait))n.wait/=r})}));
$('muteBtn').addEventListener('click',e=>{e.stopPropagation();OPT.mute=!OPT.mute;saveOpt();applyMute();if(!OPT.mute)play(72,.6)});applyMute();
$('optColor').addEventListener('change',e=>{OPT.color=e.target.checked;saveOpt();applyOpt()});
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
