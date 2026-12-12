// shared by every song page - built by dev/song_pages.py, do not edit by hand. The page gives PAGE = {id, bpm, notes, kd, root, game, more}.
let SEQ=PAGE.sh?null:PAGE.seq||null;const EXP=a=>SEQ?SEQ.map(i=>a[i]):a;let NOTES=EXP(PAGE.notes),KEY='';   // NOTES = in the order they are played (repeats written out); mark() finds the note on the sheet through SEQ
const BPM=PAGE.bpm,KD=PAGE.kd,RM=matchMedia('(prefers-reduced-motion: reduce)').matches;   // RM: the person asked their device for less motion — the page jumps instead of gliding
const PRESSED=()=>document.querySelectorAll('.ktabs button,.vtabs button,[data-tr]').forEach(b=>b.setAttribute('aria-pressed',b.classList.contains('on')));   // screen readers hear which key / version / instrument is chosen
const LBI="<svg viewBox=\"0 0 24 24\" aria-hidden=\"true\"><path d=\"M8 5.5v13a1 1 0 0 0 1.5.86l10.5-6.5a1 1 0 0 0 0-1.72L9.5 4.64A1 1 0 0 0 8 5.5z\" fill=\"currentColor\"/></svg><span>\u05d4\u05d0\u05d6\u05e0\u05d4</span>",LBS="<svg viewBox=\"0 0 24 24\" aria-hidden=\"true\"><rect x=\"6\" y=\"6\" width=\"12\" height=\"12\" rx=\"2\" fill=\"currentColor\"/></svg><span>\u05e2\u05e6\u05d9\u05e8\u05d4</span>",PPI="<svg viewBox=\"0 0 24 24\" aria-hidden=\"true\"><rect x=\"6\" y=\"5\" width=\"4\" height=\"14\" rx=\"1\" fill=\"currentColor\"/><rect x=\"14\" y=\"5\" width=\"4\" height=\"14\" rx=\"1\" fill=\"currentColor\"/></svg><span>\u05d4\u05e4\u05e1\u05e7\u05d4</span>",PRI="<svg viewBox=\"0 0 24 24\" aria-hidden=\"true\"><path d=\"M8 5.5v13a1 1 0 0 0 1.5.86l10.5-6.5a1 1 0 0 0 0-1.72L9.5 4.64A1 1 0 0 0 8 5.5z\" fill=\"currentColor\"/></svg><span>\u05d4\u05de\u05e9\u05da</span>";let AC,BUF=null,srcs=[],tm=[],playing=false;const LB=document.getElementById('listen'),SH=document.getElementById('sheet'),MK=document.createElement('div');MK.className='mark';MK.hidden=true;SH.appendChild(MK);
const PSET=(()=>{try{const q=new URLSearchParams(location.search).get('piano');if(q==='sal'||q==='ms'){sessionStorage.setItem('piano',q);return q}return sessionStorage.getItem('piano')||'ms'}catch(e){return 'ms'}})();
const SNDR=()=>{try{return localStorage.getItem('rediez-snd')==='recorder'&&!PAGE.pn}catch(e){return false}};   // general settings (Mali 12.12): listen with a recorder — not piano pieces / two hands
async function piano(){if(SNDR()&&!piano.rf){try{if(!RCD.ready())await RCD.init(AC,await (await fetch(PAGE.root+'sounds/recorder-ms.json')).json());return 'rec'}catch(e){piano.rf=1}}
  if(PAGE.p2&&!piano.fail){try{if(!PIANO.ready())await PIANO.init(AC,await (await fetch(PAGE.root+'sounds/piano-'+PSET+'.json')).json());return 'p2'}catch(e){piano.fail=1}}   // the new piano; if it can't load, the old one below
if(BUF)return BUF;const l=await (await fetch(PAGE.root+'sounds/piano.json')).json();
  BUF=await Promise.all(l.map(u=>new Promise(ok=>{const b=atob(u.includes(',')?u.split(',')[1]:u),a=new Uint8Array(b.length);for(let j=0;j<b.length;j++)a[j]=b.charCodeAt(j);AC.decodeAudioData(a.buffer,ok,()=>ok(null))})));return BUF}
let ONSET=false;
function mark(i){const V=[...SH.querySelectorAll('.kv:not([hidden])>div')].find(e=>e.offsetParent)||SH,Q=ONSET&&PAGE.oseq?PAGE.oseq:SEQ,h=V.querySelectorAll(ONSET?'rect.on':'.nh')[Q&&Q[i]!=null?Q[i]:i];if(!h){MK.hidden=true;return}const r=h.getBoundingClientRect(),sv=h.closest('svg').getBoundingClientRect(),o=SH.getBoundingClientRect();
  MK.hidden=false;MK.style.left=(r.left+r.width/2-o.left)+'px';MK.style.top=(sv.top-o.top+sv.height*(PAGE.pn?.25:.12))+'px';MK.style.height=(sv.height*(PAGE.pn?.62:.62))+'px';MK.style.width=(sv.width*.045)+'px';MK.style.marginLeft=(-sv.width*.0225)+'px';
  // keep the line being played near the top, so the next line is always in view
  const sy=h.closest('.sys'),all=[...V.querySelectorAll('.sys')],nx=all[all.indexOf(sy)+1],st=sy.getBoundingClientRect(),end=(nx||sy).getBoundingClientRect().bottom;
  const T=FS?12:70;if(st.top<T-10||end>innerHeight-8)(FS?STG:window).scrollBy({top:st.top-T,behavior:RM?'auto':'smooth'})}   // full screen: the stage scrolls, not the page
let starts=[],endT=0,raf=0,paused=false;const PB=document.getElementById('pbar'),PP=document.getElementById('pp');
let CUE=0;   // where listening starts when nothing plays (jump)
function stop(){CUE=0;MK.classList.remove('cue');ONSET=false;const hz=AC&&(PAGE.p2&&PIANO.ready()||RCD.ready());if(hz){PIANO.hush(AC);RCD.hush(AC)}srcs.forEach(x=>{try{x.stop(hz?AC.currentTime+.06:0)}catch(e){}});srcs=[];tm.forEach(clearTimeout);tm=[];cancelAnimationFrame(raf);playing=false;MK.hidden=true;LB.innerHTML=LBI;LB.classList.remove('on');PB.hidden=true;
  if(paused&&AC){AC.resume()}paused=false;PP.innerHTML=PPI}
// the marker follows the sound itself (AudioContext time), so pausing the sound pauses the marker too
function tick(){if(!playing)return;const t=AC.currentTime;let i=-1;while(i+1<starts.length&&starts[i+1]<=t)i++;if(i>=0&&i!==tick.i){tick.i=i;mark(i)}if(t>endT){stop();return}raf=requestAnimationFrame(tick)}
function pause(){if(!playing)return;paused=!paused;if(paused){AC.suspend();PP.innerHTML=PRI}else{AC.resume();PP.innerHTML=PPI}}
async function listen(from){from=typeof from==='number'?from:0;if(playing)return stop();if(listen.busy)return;listen.busy=1;if(EAR&&EAR.live)fstop();AC=AC||new(window.AudioContext||window.webkitAudioContext)();AC.resume();LB.querySelector('span').textContent='…';
  let B;try{B=await piano()}finally{listen.busy=0}playing=true;paused=false;CUE=0;MK.classList.remove('cue');LB.innerHTML=LBS;LB.classList.add('on');PB.hidden=false;PP.innerHTML=PPI;const beat=60/(BPM*SPD);let t=AC.currentTime+.15,at=0;starts=[];tick.i=-1;
  if(METRO&&(!PAGE.pn||H2)){const[na,nb]=PAGE.meter.split('/').map(Number),barQ=PAGE.bar||na*4/nb,bq=barQ/(nb===8&&na%3===0&&na>3?na/3:na),pos=PAGE.pn?PAGE.oq[from]||0:NOTES.slice(0,from).reduce((a,n)=>a+n[1],0),end=PAGE.pn?PAGE.end:NOTES.reduce((a,n)=>a+n[1],0);   // two hands (Mali 11.12): the metronome too, on the piece's own beats
    const FX=[];if(!PAGE.pn){let ps=0;NOTES.forEach((n,i)=>{ps+=n[1];if(n[2]&&i>=from)FX.push([ps,Math.min(n[1]*.5,2)])})}const xb=q=>FX.reduce((a,[e,x])=>a+(e<=q+1e-6?x:0),0);   // fermatas: the clicks after one wait for it
    let q0=from?Math.ceil((pos-PAGE.pk)/bq-1e-6)*bq+PAGE.pk:PAGE.pk-barQ;   // from the start: one bar to count in (a pickup is played inside it)
    if(!from)t+=(pos-q0)*beat;
    for(let q=q0;q<end-1e-6;q+=bq){const tt=t+(q-pos+xb(q))*beat,up=PAGE.bs?(q<PAGE.pk+1e-6?Math.abs(((q-PAGE.pk)%barQ+barQ)%barQ)<1e-6:PAGE.bs.concat(PAGE.pk).some(b=>Math.abs(b-q)<1e-6)):Math.abs(((q-PAGE.pk)%barQ+barQ)%barQ)<1e-6||Math.abs(((q-PAGE.pk)%barQ+barQ)%barQ-barQ)<1e-6;
      // a dry wooden click: a very short burst of noise through a narrow filter (a plain tone sounds like water drops)
      const o=AC.createBufferSource(),f=AC.createBiquadFilter(),g=AC.createGain();o.buffer=CLICK();f.type='bandpass';f.frequency.value=up?2600:1900;f.Q.value=4;
      o.connect(f);f.connect(g);g.connect(AC.destination);g.gain.setValueAtTime(up?1.6:1,tt);g.gain.exponentialRampToValueAtTime(.001,tt+.03);o.start(tt);o.stop(tt+.04);srcs.push(o)}}
  if(PAGE.pn){ONSET=true;const off=from?PAGE.oq[from]||0:0;starts=PAGE.oq.map((q,i)=>i<from?-1:t+(q-off)*beat);   // the marker walks every beat that sounds, both hands (Mali 10.12: it waited for the right hand, bar 5)   // a piano piece: both hands (Mali 10.12)
    // schedule a few seconds ahead at a time (not all 450+ notes at once — phones choke on that and the sound breaks up)
    const EV=PAGE.pn.filter(e=>e[1]>=off-1e-6);let k=0;const pump=()=>{if(!playing)return;const lim=AC.currentTime+3;
      while(k<EV.length){let[m,q,len,v,v0]=EV[k];const at=t+(q-off)*beat;if(at>lim)break;k++;if(MKOFF)v=v0;   // performance marks off: every note at its plain loudness
        if(B==='p2'){const s=PIANO.note(AC,AC.destination,m,at,len*beat,v);if(s)srcs.push(s);continue}
        const b=B[m-60];if(b){const s=AC.createBufferSource(),g=AC.createGain();s.buffer=b;s.connect(g);g.connect(AC.destination);g.gain.setValueAtTime(.85*v,at);g.gain.setTargetAtTime(0,at+Math.max(.3,len*beat*.9),.15);s.start(at);s.stop(at+len*beat+1);srcs.push(s)}}
      if(k<EV.length)tm.push(setTimeout(pump,400))};pump();
    endT=t+(PAGE.end-off)*beat+.5;raf=requestAnimationFrame(tick);return}
  let q=0;const bar=PAGE.bar||4,down=x=>PAGE.bs?PAGE.bs.concat(PAGE.pk).some(y=>Math.abs(y-x)<1e-6):Math.abs(((x-PAGE.pk)%bar+bar)%bar)<1e-6;
  const TRL=(m,u,t0,d,fn)=>{const n=Math.max(4,2*Math.round(d/.25)),st=d/n;for(let k=0;k<n;k++)fn(k%2?m:u,t0+k*st,st)};   // a trill: upper/main in turn over the whole note, even (an eighth at 120 = 4 × 62ms; Mali 11.12: a bit slower), ends on the main note   // a trill: upper and main note in turn, from the upper one, then the main note to the end (Mali 11.12)
  NOTES.forEach(([m,len,fe,tu,gm],i)=>{const q0=q;q+=len;if(i<from){starts.push(-1);return}if(fe)len+=Math.min(len*.5,2);
    if(B==='p2'||B==='rec'){starts.push(t+at);const vel=Math.min(1,.62+(down(q0)?.1:Math.abs(q0-Math.round(q0))<1e-6?.03:0)+(len>=2?.05:0)+(i===NOTES.length-1?.04:0));   // a little stress on the bar's first beat and on long notes, like a person playing
      const pn=(mm,a2,d2,vv)=>{const s=B==='rec'?RCD.note(AC,AC.destination,mm+12,a2,d2*.97,vv):PIANO.note(AC,AC.destination,mm,a2,d2,vv);if(s)srcs.push(s)},gd=gm?Math.min(.25,len/2)*beat:0;if(gm)pn(gm,t+at,gd,vel);   // a grace note: on the beat, a sixteenth taken from its note (Mali 11.12)
      if(tu&&!MKOFF)TRL(m,tu,t+at+gd,len*beat-gd,(mm,a2,d2)=>pn(mm,a2,d2,vel*.9));else pn(m,t+at+gd,len*beat-gd,gm?vel*.92:vel);at+=len*beat;return}
    starts.push(t+at);const one=(mm,a2,d2)=>{const b=B[mm-60];if(!b)return;const s=AC.createBufferSource(),g=AC.createGain();s.buffer=b;s.connect(g);g.connect(AC.destination);g.gain.setValueAtTime(.85,a2);g.gain.setTargetAtTime(0,a2+Math.max(d2<.25?.05:.3,d2*.9),d2<.25?.04:.15);s.start(a2);s.stop(a2+d2+1);srcs.push(s)};const gd=gm?Math.min(.25,len/2)*beat:0;if(gm)one(gm,t+at,gd);if(tu&&!MKOFF)TRL(m,tu,t+at+gd,len*beat-gd,one);else one(m,t+at+gd,len*beat-gd);
    at+=len*beat});endT=t+at+.5;raf=requestAnimationFrame(tick)}
LB.addEventListener('click',()=>listen(CUE));
// piano pieces: 'סימני ביצוע' shows / hides dynamics, slurs and hairpins, and listening follows them or not (Mali 10.12); remembered for every piece
const MKB=document.getElementById('marks');let MKOFF=false;try{MKOFF=localStorage.getItem('rediez-marks')==='0'}catch(e){}
if(MKB&&(PAGE.pn||PAGE.mk)){MKB.checked=!MKOFF;SH.classList.toggle('nomarks',MKOFF);MKB.addEventListener('change',()=>{MKOFF=!MKB.checked;SH.classList.toggle('nomarks',MKOFF);try{localStorage.setItem('rediez-marks',MKOFF?'0':'1')}catch(e){}
  if(playing){const i=Math.max(0,tick.i);stop();listen(i)}})}
// listening speed: slow / normal / fast (saved for every song page); changing it while the tune plays goes on from the same note
let SPD=1;try{SPD=+(localStorage.getItem('rediez-speed')||1)||1}catch(e){}
const RT=document.getElementById('rate'),SPS=[1,1.3,.7];if(!SPS.includes(SPD))SPD=1;
const paintSp=()=>{if(RT){RT.textContent=String(SPD).replace(/^0/,'0')+'×';RT.setAttribute('aria-label',RT.textContent+' – מהירות ההאזנה')}};paintSp();   // one button, like a voice message: 1× → 1.3× → 0.7× → 1×
if(RT)RT.addEventListener('click',()=>{SPD=SPS[(SPS.indexOf(SPD)+1)%SPS.length];try{localStorage.setItem('rediez-speed',SPD)}catch(e){}paintSp();
  if(playing){const at=Math.max(0,tick.i),wasP=paused;stop();listen(at).then(()=>{if(wasP)pause()})}});
// metronome: one bar to count in, then a click on every beat; saved for every song page; switching it while the tune plays goes on from the same note
let CK=null;const CLICK=()=>{if(!CK){CK=AC.createBuffer(1,Math.round(AC.sampleRate*.04),AC.sampleRate);const d=CK.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=(Math.random()*2-1)*Math.exp(-i/(AC.sampleRate*.004))}return CK};
let METRO=false;try{METRO=localStorage.getItem('rediez-metro')==='1'}catch(e){}
const MT=document.getElementById('metro');if(MT){MT.checked=METRO;MT.addEventListener('change',()=>{METRO=MT.checked;try{localStorage.setItem('rediez-metro',METRO?'1':'0')}catch(e){}
  if(playing){const at=Math.max(0,tick.i),wasP=paused;stop();listen(at).then(()=>{if(wasP)pause()})}})}
PP.addEventListener('click',pause);document.getElementById('ps').addEventListener('click',stop);
document.addEventListener('rediez:set',e=>{const{k,v}=e.detail;   // the general settings sheet (list.js): follow it right away
  if(k==='rediez-speed'){SPD=SPS.includes(+v)?+v:1;paintSp()}else if(k==='rediez-metro'){METRO=v==='1';if(MT)MT.checked=METRO}else if(k==='rediez-col'||k==='rediez-nm'){VP();return}else if(k!=='rediez-snd'||PAGE.pn)return;
  if(playing){const at=Math.max(0,tick.i),wasP=paused;stop();listen(at).then(()=>{if(wasP)pause()})}});
// space bar: pause / go on while the tune plays; start it when nothing plays
addEventListener('keydown',e=>{const ae=document.activeElement;if(e.code!=='Space'||e.repeat||ae&&/^(BUTTON|A|INPUT|TEXTAREA|SELECT|IFRAME|SUMMARY)$/.test(ae.tagName)||!G.hidden)return;e.preventDefault();   // not when a button, link or toggle has the focus: there Space presses it (keyboard users, WCAG 2.1.1)
  if(playing)pause();else if(!(EAR&&EAR.live))listen(CUE)});
// ---- jump (Mali 10.12, PAGE.jp): tap a note → the marker moves there. Nothing playing: listening starts from it ·
// listening: it goes on from there · following with the mic: it waits for that note. ← / → = one note back / on.
function hits(){const V=[...SH.querySelectorAll('.kv:not([hidden])>div')].find(e=>e.offsetParent)||SH;return[...V.querySelectorAll(PAGE.pn&&!(EAR&&EAR.live)?'rect.on':'.nh')]}
function seqOf(v,near){const Q=PAGE.pn&&!(EAR&&EAR.live)?PAGE.oseq:SEQ;if(!Q)return v;let b=-1;for(let i=0;i<Q.length;i++)if(Q[i]===v){if(b<0)b=i;if(i>=near){b=i;break}}return b}   // with repeats a note sounds twice: take the next time it comes
function jumpTo(i){const live=EAR&&EAR.live,n=live||!PAGE.pn?NOTES.length:PAGE.oq.length;if(i<0||i>=n)return;
  if(live){FI=i;lastT=0;MISS=0;mark(i);return}
  if(playing){const wp=paused;stop();listen(i).then(()=>{if(wp)pause()});return}
  CUE=i;ONSET=!!PAGE.pn;mark(i);MK.classList.add('cue')}
if(PAGE.jp){SH.classList.add('jp');
  SH.addEventListener('click',e=>{const sv=e.target.closest&&e.target.closest('svg');if(!sv||!SH.contains(sv))return;const H=hits(),here=H.filter(h=>h.closest('svg')===sv);if(!here.length)return;
    let b=here[0],bd=1e9;here.forEach(h=>{const r=h.getBoundingClientRect(),d=Math.abs(r.left+r.width/2-e.clientX);if(d<bd){bd=d;b=h}});   // the note nearest to the tap, on that line
    const live=EAR&&EAR.live;jumpTo(seqOf(H.indexOf(b),playing?Math.max(0,tick.i):live?FI:CUE))});
  addEventListener('keydown',e=>{if(!G.hidden||!(e.key==='ArrowRight'||e.key==='ArrowLeft'))return;const ae=document.activeElement;if(ae&&/^(INPUT|TEXTAREA|SELECT|IFRAME)$/.test(ae.tagName))return;
    const live=EAR&&EAR.live;if(!playing&&!live&&MK.hidden)return;e.preventDefault();jumpTo((playing?Math.max(0,tick.i):live?FI:CUE)+(e.key==='ArrowRight'?1:-1))})}
for(const id of['mono','nonames'])document.getElementById(id).addEventListener('change',e=>document.getElementById('sheet').classList.toggle(id,!e.target.checked));
// general settings (Mali 12.12): colours / note names 'always' or 'never' instead of by the song's level. DEFV = what the level gives (the page, or the version chosen)
const DEFV={mono:document.getElementById('mono').checked,nonames:document.getElementById('nonames').checked};
function VP(){if(PAGE.pn||H2)return;for(const[id,k]of[['mono','rediez-col'],['nonames','rediez-nm']]){const c=document.getElementById(id);let p=null;try{p=localStorage.getItem(k)}catch(e){}const w=p==='1'?true:p==='0'?false:DEFV[id];if(c.checked!==w){c.checked=w;c.dispatchEvent(new Event('change'))}}}
// the page holds only the first key's music; the other keys and the guitar tab come from one more file, the first time they're needed
let FULL=null;function full(){return FULL=FULL||fetch(PAGE.more).then(r=>{if(!r.ok)throw r.status;return r.text()}).then(h=>{const cur=KEY||Object.keys(KD)[0]||'',t=document.createElement('template');t.innerHTML=h;
  SH.querySelectorAll('.kv').forEach(e=>e.remove());SH.prepend(t.content);SH.querySelectorAll('.kv').forEach(e=>e.hidden=e.dataset.k!==cur);mergeZ()}).catch(e=>{FULL=null;throw e})}
document.getElementById('tabs').addEventListener('change',async e=>{if(e.target.checked)await full();SH.classList.toggle('tabs',e.target.checked);if(!MK.hidden&&EAR&&EAR.live)mark(FI)});   // guitar tab under the music (fret numbers, first position)
const G=document.getElementById('game'),F=document.getElementById('gameFrame');
const openGame=()=>{if(FS)setFS(false);if(EAR&&EAR.live)fstop();stop();F.src=PAGE.game+'?song='+PAGE.id+'&embed=1'+(KEY?'&key='+encodeURIComponent(KEY):'')+(SHORT==='s'?'&v=short':SHORT==='m'||PAGE.gmax?'&v=mid':'');G.hidden=false;document.body.style.overflow='hidden';BEHIND().forEach(e=>e.inert=true);document.getElementById('closeGame').focus()};
const BEHIND=()=>document.querySelectorAll('body>*:not(#game):not(script)');   // while the game is open, the page behind it is out of reach (keyboard / screen reader)
const closeGame=()=>{if(G.hidden)return;G.hidden=true;F.src='about:blank';document.body.style.overflow='';BEHIND().forEach(e=>e.inert=false);document.getElementById('playGame').focus()};
addEventListener('keydown',e=>{if(e.key==='Escape'&&!G.hidden)closeGame()});
document.getElementById('playGame').addEventListener('click',e=>{e.preventDefault();openGame()});
// ---- play on an instrument: the page listens and the marker follows the player on this sheet ----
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
const PCN=['דו','דו♯','רה','מי♭','מי','פה','פה♯','סול','סול♯','לה','סי♭','סי'],FB=document.getElementById('followGame'),FBI=FB.innerHTML,TB=document.getElementById('trBox'),HD=document.getElementById('heard');
let EAR=null,FI=0,TR=0;try{TR=+(localStorage.getItem('rediez-tr')||0)}catch(e){}
const fpc=i=>NOTES[i]?((NOTES[i][0]%12)+12)%12:-1;
function paintTr(){TB.querySelectorAll('[data-tr]').forEach(b=>b.classList.toggle('on',+b.dataset.tr===TR));PRESSED()}
TB.querySelectorAll('[data-tr]').forEach(b=>b.addEventListener('click',()=>{TR=+b.dataset.tr;try{localStorage.setItem('rediez-tr',TR)}catch(e){}paintTr()}));paintTr();
function fstop(){if(EAR)EAR.stop();FB.classList.remove('on','done');FB.innerHTML=FBI;MK.hidden=true;MK.classList.remove('follow','miss');TB.hidden=true;HD.textContent=''}
let lastT=0,beat=60/BPM,guard=0,REC=[],MISS=0;   // REC = the last notes heard, to find our place again   // when the last note was heard, the player's own tempo (seconds a beat), and a short "already counted" window
function fgo(n){const t=AC.currentTime;
  if(lastT&&n===FI+1&&FI>0&&!NOTES[FI-1][2]){const b=(t-lastT)/NOTES[FI-1][1];if(b>.12&&b<4)beat=beat*.6+b*.4}   // learn the player's tempo from how long the last note took
  lastT=t;FI=n;
  if(FI>=NOTES.length){fstop();HD.textContent='';FB.querySelector('span').textContent='כל הכבוד! 🎉 שוב';FB.classList.add('done');return}
  mark(FI)}
function fheard(p){const t=AC.currentTime;
  if(t<guard&&p===fpc(FI-1))return;   // this note was already counted by its length (see flevel)
  REC=REC.concat(p).slice(-4);
  for(let k=0;k<3;k++)if(p===fpc(FI+k)){MISS=0;fgo(FI+k+1);return}   // the next note, or up to two notes further (notes we missed or the player skipped)
  // lost? the player went on playing (2 notes in a row that don't fit): look for the last 4 notes heard as a run in the song, the nearest one to where we are
  if(++MISS>=2)for(const n of[4]){if(REC.length<n)continue;const r=REC.slice(-n);let best=-1,bs=0;
    for(let j=n-1;j<NOTES.length;j++){let ok=true;for(let q=0;q<n;q++)if(fpc(j-n+1+q)!==r[q]){ok=false;break}
      const d=j+1-FI,s=d>=0?d:-2*d;if(ok&&(best<0||s<bs)){best=j;bs=s}}   // the nearest run; going back counts double
    if(best>=0&&best+1!==FI){MISS=0;lastT=0;fgo(best+1);return}}
  MK.classList.add('miss');setTimeout(()=>MK.classList.remove('miss'),350)}   // another note: the marker waits
function flevel(p){if(p>=0)HD.textContent='🎤 '+PCN[p];if(p<0||!lastT||FI<1)return;const t=AC.currentTime,L=NOTES[FI-1][1];
  // the same note again, played without a gap (legato): once it has lasted its length in the player's tempo, count the next one
  if(p===fpc(FI-1)&&p===fpc(FI)&&t-lastT>.9*L*beat){guard=t+.35*L*beat+.2;fgo(FI+1)}}
FB.addEventListener('click',async()=>{if(EAR&&EAR.live)return fstop();stop();
  AC=AC||new(window.AudioContext||window.webkitAudioContext)();AC.resume();
  EAR=EAR||makeEar({ac:()=>AC,tr:()=>TR,target:()=>fpc(FI),note:fheard,level:flevel});
  try{await EAR.start()}catch(e){FB.querySelector('span').textContent=e&&e.name==='NotAllowedError'?'אין אישור למיקרופון':'המיקרופון לא נפתח';return}
  FI=PAGE.pn?0:CUE;CUE=0;MK.classList.remove('cue');lastT=0;guard=0;REC=[];MISS=0;MK.classList.add('follow');mark(FI);FB.classList.remove('done');FB.classList.add('on');FB.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="9" y="3" width="6" height="11" rx="3" fill="none" stroke="currentColor" stroke-width="2"/><path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21M9 21h6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg><span>מקשיבים · עצירה</span>';TB.hidden=false;HD.textContent='🎤 …'});
// a sheet's id = its key, + '~s' for the short version (songs.js sh:8, switch versions); the page opens on the short one
let SHORT=PAGE.sh?'s':'';const vid=(k,sh)=>(k||PAGE.k0)+(sh?'~'+sh:'');   // SHORT = the version: 's' short, 'm' middle (songs.js sm, Mali 11.12), '' full
async function setKey(k){if(!KD[k])return;if(H2)await setHands(false);await full();stop();if(EAR&&EAR.live){FI=0;setTimeout(()=>mark(0),50)}const[kb,vs]=(k+'~').split('~'),was=SHORT;SHORT=vs||'';if(PAGE.sh&&was!==SHORT){const lv=PAGE.lv[SHORT||'f'],L=document.querySelector('.lvl');if(L){L.textContent='רמה: '+lv;L.className='lvl lv'+['מתחילים','בינוני','מתקדם'].indexOf(lv)}
  for(const id of['mono','nonames']){const c=document.getElementById(id);c.checked=DEFV[id]=!!SHORT&&lv!=='מתקדם'&&!(id==='mono'&&PAGE.mm&&lv==='בינוני');c.dispatchEvent(new Event('change'))}VP()}   // full version, or any advanced one: no colours and no note names by default (Mali 9.12); the level shown follows the version
KEY=kb===PAGE.k0?'':kb;SEQ=SHORT?null:PAGE.seq||null;NOTES=EXP(KD[k].n);document.querySelectorAll('.kv').forEach(e=>e.hidden=e.dataset.k!==k);document.querySelectorAll('.ktabs button[data-k]').forEach(b=>b.classList.toggle('on',b.dataset.k===kb));document.querySelectorAll('.vtabs button[data-v]').forEach(b=>b.classList.toggle('on',b.dataset.v===SHORT));PRESSED();
  document.getElementById('keyName').textContent=KD[k].key;document.getElementById('noteNames').textContent=KD[k].names;const q=new URLSearchParams();if(KEY)q.set('key',KEY);if(PAGE.sh&&SHORT!=='s')q.set('v',SHORT==='m'?'mid':'full');history.replaceState(null,'',q.toString()?'?'+q:location.pathname)}
document.querySelectorAll('[data-k]').forEach(b=>b.tagName==='BUTTON'&&b.addEventListener('click',()=>setKey(vid(b.dataset.k,SHORT))));
document.querySelectorAll('.vtabs button[data-v]').forEach(b=>b.addEventListener('click',()=>setKey(vid(KEY,b.dataset.v))));
// two hands (Mali 11.12, minuet): the same page also shows the piano version with both hands — the melody, its repeats and the mic follow stay the same
var H2=false;const H2B=document.querySelectorAll('.vtabs button[data-h]'),H2K=['pn','mt','oq','end','oseq','mseq'];
async function setHands(on){if(!PAGE.h2||on===H2)return;await full();stop();if(EAR&&EAR.live)fstop();if(on&&KEY)await setKey(vid('',SHORT));H2=on;
  for(const id of['mono','nonames']){const c=document.getElementById(id);if(on)c.dataset.was=c.checked?'1':'';c.checked=on?false:c.dataset.was==='1';c.dispatchEvent(new Event('change'))}   // the piano sheet has no colours or names (Mali 11.12: with colours on it showed nothing) — back to her choice after
  if(on)Object.assign(PAGE,PAGE.h2);else H2K.forEach(k=>delete PAGE[k]);
  SEQ=on||!SHORT?PAGE.seq||null:null;NOTES=EXP(KD[vid(KEY,on?'':SHORT)].n);   // two hands = the full melody with its repeats
  {const lv=PAGE.lv[on?'h':PAGE.sh&&SHORT?SHORT:'f'],L=document.querySelector('.lvl');if(L&&lv){L.textContent='רמה: '+lv;L.className='lvl lv'+['מתחילים','בינוני','מתקדם'].indexOf(lv)}}
  if(PAGE.sh)document.querySelectorAll('.vtabs button[data-v]').forEach(b=>b.classList.toggle('on',!on&&b.dataset.v===SHORT));const M=document.querySelector('main');M.classList.toggle('pno',on);M.classList.toggle('h2',on);
  SH.querySelectorAll('.kv').forEach(e=>e.hidden=on?e.dataset.k!=='2h':e.dataset.k!==vid(KEY,SHORT));H2B.forEach(b=>b.classList.toggle('on',(b.dataset.h==='2')===on));PRESSED();
  const q=new URLSearchParams(location.search);if(on)q.set('v','2h');else q.delete('v');history.replaceState(null,'',q.toString()?'?'+q:location.pathname)}
H2B.forEach(b=>b.addEventListener('click',()=>setHands(b.dataset.h==='2')));
if(PAGE.h2&&new URLSearchParams(location.search).get('v')==='2h')setHands(true);
// safety net (Mali 11.12): never an empty sheet. If the view asked for isn't on the page, the switches that are on are turned off one by one (names, tabs, colours) until notes show; no sheet for the version → the first one
{const shown=()=>[...SH.querySelectorAll('.kv:not([hidden])')].some(v=>[...v.children].some(e=>e.offsetHeight>0));let tm=0;
  const fix=()=>{if(shown())return;if(!SH.querySelector('.kv:not([hidden])')){const v=SH.querySelector(`.kv[data-k="${vid(KEY,SHORT)}"]`)||SH.querySelector(`.kv[data-k^="${KEY||PAGE.k0}"]`)||SH.querySelector('.kv');if(v)v.hidden=false;if(shown())return}for(const[id,on]of[['nonames',true],['tabs',true],['mono',true]]){const c=document.getElementById(id);if(c&&c.checked===on&&!c.closest('[hidden]')){c.checked=!on;c.dispatchEvent(new Event('change'));if(shown())return}}
};
  new MutationObserver(()=>{clearTimeout(tm);tm=setTimeout(fix,350)}).observe(SH,{subtree:true,childList:true,attributes:true,attributeFilter:['hidden','class']})}
PRESSED();
{const u=new URLSearchParams(location.search),k=u.get('key'),uv=u.get('v'),f=PAGE.sh&&(uv==='full'||uv==='mid'&&PAGE.sm);if(k||f)setKey(vid(k,!PAGE.sh?'':uv==='full'?'':uv==='mid'&&PAGE.sm?'m':'s'))}
VP();   // the visitor's colours / names choice (general settings)
document.getElementById('closeGame').addEventListener('click',closeGame);
// ---- bigger / smaller notes (switch zoom) and full screen (switch fullscreen) — Mali 9.12 ----
// one ladder from small to big: 8 / 6 / 5 / 4 / 3 / 2 / 1 bars a line (fewer bars = bigger notes). Computer opens on 4, phone on 2.
const ZL=[['s8',1],['s6',1],['s5',1],['wide',1],['s3',1],['narrow',1],['s1',1]],ZK=()=>FS?'rediez-zoom-fs':'rediez-zoom',ZD=()=>{if(matchMedia('(max-width:600px)').matches)return 5;if(!FS)return 3;const w=innerWidth-24,want=Math.min(836,w)/520;let b=3,d=1e9;[[0,940],[1,720],[2,620],[3,520]].forEach(([i,W])=>{const x=Math.abs(w/W-want);if(x<d){d=x;b=i}});return b};   // full screen on a computer: start with notes about as big as on the normal page — more bars a line (Mali 9.12)
let ZI=null,ZH=null,FS=false;const zsaved=()=>{try{const z=localStorage.getItem(ZK());if(z!==null&&ZL[+z])return +z}catch(e){}return null};ZI=zsaved();
function mergeZ(){if(!ZH)return;const t=document.createElement('template');t.innerHTML=ZH;
  SH.querySelectorAll('.kv').forEach(kv=>{if(kv.querySelector('.s8'))return;const z=[...t.content.querySelectorAll('.kz')].find(e=>e.dataset.k===kv.dataset.k);if(z)kv.append(...z.children)})}
let ZF=null;const zload=()=>ZF=ZF||fetch(PAGE.more.replace(/\.html(\?v=\w+)?$/,'-z.html')+(PAGE.zv?'?v='+PAGE.zv:'')).then(r=>{if(!r.ok)throw r.status;return r.text()}).then(h=>{ZH=h;mergeZ()}).catch(e=>{ZF=null;throw e});
const ZO=document.getElementById('zOut'),ZN=document.getElementById('zIn'),ZR=document.getElementById('zReset');
async function zoom(i,keep){i=Math.max(0,Math.min(ZL.length-1,i));
const[l,w]=ZL[i];if(/^s/.test(l))try{await zload()}catch(e){return}
  ZI=i;if(!keep)try{localStorage.setItem(ZK(),i)}catch(e){}
  const base=matchMedia('(max-width:600px)').matches?5:3,on=i!==base;SH.classList.toggle('z',on);if(on){SH.dataset.l=l;SH.style.setProperty('--zw',w*100+'%')}else{delete SH.dataset.l;SH.style.removeProperty('--zw')}
  ZO.disabled=i===0;ZN.disabled=i===ZL.length-1;const ch=i!==ZD();ZR.disabled=!ch;ZR.textContent=ch?'↺ רגיל':'גודל';ZR.setAttribute('aria-label',ch?'חזרה לגודל הרגיל':'גודל התווים');if(playing&&tick.i>=0)mark(tick.i);else if(!MK.hidden&&EAR&&EAR.live)mark(FI)}   // at the smallest / biggest the button stays, just greyed (buttons don't disappear)
ZO.addEventListener('click',()=>zoom((ZI??ZD())-1));ZR.addEventListener('click',()=>{zoom(ZD(),true);ZI=null;try{localStorage.removeItem(ZK())}catch(e){}});ZN.addEventListener('click',()=>zoom((ZI??ZD())+1));
if(ZI!==null)zoom(ZI,true);else{ZO.disabled=ZD()===0;ZN.disabled=false}
// full screen: the player, the settings and the music fill the screen (the page's real full screen where the browser has it; on iPhone the window)
const STG=document.getElementById('stage'),FSB=document.getElementById('fsBtn'),FSI=FSB.innerHTML;
function setFS(on){if(on===FS)return;FS=on;document.body.classList.toggle('fs',on);{const z=zsaved();ZI=z;zoom(z??ZD(),true).then(()=>{ZI=z})}FSB.setAttribute('aria-pressed',on);FSB.innerHTML=on?"<svg viewBox=\"0 0 24 24\" aria-hidden=\"true\"><path d=\"M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/></svg><span>\u05d9\u05e6\u05d9\u05d0\u05d4 \u05de\u05de\u05e1\u05da \u05de\u05dc\u05d0</span>":FSI;
  const d=document,el=d.documentElement;
  if(on){if(el.requestFullscreen)el.requestFullscreen().catch(()=>{});else if(el.webkitRequestFullscreen)el.webkitRequestFullscreen()}
  else if(d.fullscreenElement||d.webkitFullscreenElement){(d.exitFullscreen||d.webkitExitFullscreen).call(d)}
  if(on)hint();else HN.classList.remove('on');if(playing&&tick.i>=0)setTimeout(()=>mark(tick.i),80)}
FSB.addEventListener('click',()=>setFS(!FS));document.getElementById('fsX').addEventListener('click',()=>setFS(false));
const HN=document.getElementById('fsHint');let hnT=0;   // how to get out: a short note when full screen opens (Esc on a computer, the same button on a phone)
function hint(){HN.innerHTML=matchMedia('(hover:hover)').matches?'ליציאה ממסך מלא: <kbd>Esc</kbd>':'ליציאה ממסך מלא: הכפתור בפינה';HN.classList.add('on');clearTimeout(hnT);hnT=setTimeout(()=>HN.classList.remove('on'),3500)}
for(const ev of['fullscreenchange','webkitfullscreenchange'])document.addEventListener(ev,()=>{if(FS&&!(document.fullscreenElement||document.webkitFullscreenElement))setFS(false)});   // the browser's own Esc / back
addEventListener('keydown',e=>{if(e.key==='Escape'&&FS&&G.hidden)setFS(false)});
