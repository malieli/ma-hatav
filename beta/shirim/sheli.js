// התווים שלי (shirim/sheli/) — a visitor's own sheet music. Mali 10.12.
// The visitor uploads a PDF or a picture, types the notes in (on a keyboard on the screen, or as text), and gets a page
// that looks and works like every song page: song.js does the listening, the marker, the size, full screen and printing.
// Everything stays in this browser (IndexedDB 'rediez-mine'); nothing is sent anywhere.
// The music is drawn by the game's own drawing code (tavli.sheet), from a hidden copy of the game (../../?render=1).
// Notes are kept in the songs.js text form: 'G4 1,A4 .5 r.5,…' (pitch, length in quarter notes, r = a rest after the note).
(()=>{
const ME=document.currentScript,SONGJS=ME.dataset.song,PIANOJS=ME.dataset.piano,FLAGS=JSON.parse(ME.dataset.flags||'{}');
const $=id=>document.getElementById(id),E=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const NM=['דו','רה','מי','פה','סול','לה','סי'],LET='CDEFGAB',PC=[0,2,4,5,7,9,11];
const KEYS=[['דו מז׳ור',0],['לה מינור',0],['סול מז׳ור',1],['מי מינור',1],['רה מז׳ור',2],['סי מינור',2],['לה מז׳ור',3],['פה♯ מינור',3],['מי מז׳ור',4],['דו♯ מינור',4],
  ['פה מז׳ור',-1],['רה מינור',-1],['סי♭ מז׳ור',-2],['סול מינור',-2],['מי♭ מז׳ור',-3],['דו מינור',-3],['לה♭ מז׳ור',-4],['פה מינור',-4]];
const METERS=['4/4','3/4','2/4','6/8','3/8'];
const DUR=[[4,'שלם'],[2,'חצי'],[1,'רבע'],[.5,'שמינית'],[.25,'שש־עשרה']];
const SH=[3,0,4,1,5,2,6],FL=[6,2,5,1,4,0,3];   // letters (C=0) that the key signature makes sharp / flat, in order
const ksAlt=(ks,l)=>ks>0&&SH.slice(0,ks).includes(l)?1:ks<0&&FL.slice(0,-ks).includes(l)?-1:0;
const barQ=m=>{const[a,b]=m.split('/').map(Number);return a*4/b};
const fmt=x=>String(+x.toFixed(3)).replace(/^0\./,'.');

// ---------- the store (this browser only) ----------
const DB=new Promise((ok,no)=>{const r=indexedDB.open('rediez-mine',1);r.onupgradeneeded=()=>r.result.createObjectStore('songs',{keyPath:'id'});r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error)});
const tx=async(mode,f)=>{const db=await DB;return new Promise((ok,no)=>{const t=db.transaction('songs',mode),st=t.objectStore('songs');const r=f(st);t.oncomplete=()=>ok(r&&r.result);t.onerror=()=>no(t.error)})};
const all=()=>tx('readonly',s=>s.getAll()),get=id=>tx('readonly',s=>s.get(id)),put=rec=>tx('readwrite',s=>s.put(rec)),del=id=>tx('readwrite',s=>s.delete(id));

// ---------- the game's drawing code, from a hidden copy of the game ----------
let TV=null;
const tavli=()=>TV||(TV=new Promise((ok,no)=>{const f=document.createElement('iframe');f.src=(FLAGS.game||'../../')+'?render=1';f.title='';f.tabIndex=-1;f.setAttribute('aria-hidden','true');
  f.style.cssText='position:fixed;width:1px;height:1px;inset:0 auto auto 0;border:0;opacity:0;pointer-events:none';document.body.appendChild(f);
  let n=0;const w=()=>{try{const t=f.contentWindow.tavli;if(t&&t.prep)return ok(t)}catch(e){}if(++n>200)return no(new Error('render'));setTimeout(w,50)};f.onload=w}));
const nstr=(r,L)=>(L||r.notes).map(x=>x.p+' '+fmt(x.b)+(x.r?' r'+fmt(x.r):'')).join(',');
const song=(T,r)=>T.prep({id:'mine-'+r.id,t:r.t||'',m:r.m,ks:r.ks,bar:barQ(r.m),pk:r.pk||0,c:'',bpm:r.bpm||90,n:nstr(r)});
const parseP=p=>{p=p.split('+')[0];const m=/^([A-G])(#|b)?(\d)$/.exec(p);return m&&{l:LET.indexOf(m[1]),a:m[2]==='#'?1:m[2]==='b'?-1:0,o:+m[3]}};
const midi=p=>{const q=parseP(p);return 12*(q.o+1)+PC[q.l]+q.a},midiTop=p=>Math.max(...p.split('+').map(midi));
const pname=(p,oct=true)=>p.split('+').map(x=>{const q=parseP(x);return NM[q.l]+(q.a>0?'♯':q.a<0?'♭':'')+(oct?'<sub>'+q.o+'</sub>':'')}).join('<br>');
const P_=r=>r.inst==='piano',count=n=>n===1?'תו אחד':n+' תווים',total=r=>r.inst==='piano'?(r.rh||[]).length+(r.lh||[]).length:r.notes.length;
// ---------- piano (two hands, Mali 10.12): each hand is one line of notes/chords ('C4+E4 1'); they become bars for dev/piano_sheet.js's drawer ----------
let PJ=null;const pianoReady=()=>PJ||(PJ=new Promise((ok,no)=>{const s=document.createElement('script');s.src=PIANOJS;s.onload=ok;s.onerror=no;document.head.appendChild(s)}));
function pbars(r){const L=barQ(r.m),H={};
  ['rh','lh'].forEach(h=>{H[h]=[];(r[h]||[]).forEach(x=>{H[h].push({p:x.p.split('+'),d:x.b});if(x.r)H[h].push({p:[],d:x.r})})});
  const tot=h=>H[h].reduce((a,e)=>a+e.d,0),T=Math.max(L,Math.ceil((Math.max(tot('rh'),tot('lh'))-1e-6)/L)*L),nb=Math.round(T/L);
  const B=Array.from({length:nb},()=>({rh:[[],[]],lh:[[],[]]})),VI={rh:0,lh:1};   // the drawer has two voices a hand (up, down): the right hand is the upper voice, the left hand the lower one
  ['rh','lh'].forEach(h=>{let q=0;const put=(p,d)=>{while(d>1e-6){const bi=Math.min(nb-1,Math.floor((q+1e-6)/L)),take=Math.min(d,(bi+1)*L-q);B[bi][h][VI[h]].push({p,d:+take.toFixed(4),t:p.length>0&&d-take>1e-6});q+=take;d-=take}};
    H[h].forEach(e=>put(e.p,e.d));if(T-q>1e-6)put([],T-q)});
  return B}
const psheet=(r,B,per,W)=>pianoSVG(B,{per,W,ks:r.ks,m:r.m,tempo:'',MG:PIANO_MG,sp:W>400?6.2:5,style:'mid'});
function pplay(B,L){const ev=[],open={};let q0=0;   // = dev/pieces/piece.py play(), without marks
  B.forEach(b=>{['rh','lh'].forEach(h=>b[h].forEach((v,vi)=>{let q=q0;v.forEach(e=>{const tp=e.p.length?Math.max(...e.p.map(midi)):null;
    e.p.forEach(p=>{const m=midi(p),k=h+vi+':'+m;let x;if(open[k]){x=open[k];delete open[k];x.l+=e.d}else{const mel=h==='rh'&&vi===0&&m===tp,v0=mel?.74:h==='rh'?.5:.56;x={m,s:q,l:e.d,v:v0,v0,mel};ev.push(x)}if(e.t)open[k]=x});q+=e.d})}));q0+=L});
  ev.sort((a,b)=>a.s-b.s||a.m-b.m);const M=ev.filter(x=>x.mel),R3=x=>+x.toFixed(3);
  const oq=[];B.forEach((b,i)=>{const ons=new Set([0]);['rh','lh'].forEach(h=>b[h].forEach(v=>{let t=0;v.forEach(e=>{ons.add(R3(t));t+=e.d})}));oq.push(...[...ons].sort((a,b)=>a-b).map(t=>R3(i*L+t)))});
  return {oq,pn:ev.map(x=>[x.m,R3(x.s),R3(x.l),x.v,x.v0]),mt:M.map(x=>R3(x.s)),notes:M.map((x,i)=>[x.m,R3((i+1<M.length?M[i+1].s:q0)-x.s)]),end:q0}}

// ---------- the list ----------
async function showList(){
  $('mine').hidden=false;$('h1').textContent='התווים שלי';const L=(await all()).sort((a,b)=>(b.updated||0)-(a.updated||0));
  $('mempty').hidden=!!L.length;
  $('mlist').innerHTML=L.map(r=>`<li><a class="mt" href="?s=${E(r.id)}"><b>${E(r.t||'בלי שם')}</b><span>${r.inst==='piano'?'פסנתר · ':''}${count(total(r))} · ${new Date(r.updated||r.created).toLocaleDateString('he-IL')}</span></a>
    <span class="ma"><a href="#edit/${E(r.id)}">עריכה</a><button type="button" data-del="${E(r.id)}">מחיקה</button></span></li>`).join('');
  $('mlist').onclick=async e=>{const b=e.target.closest('[data-del]');if(!b)return;const r=await get(b.dataset.del);
    if(confirm(`למחוק את "${r.t||'בלי שם'}"? אי אפשר לבטל.`)){await del(r.id);showList()}};
}

// ---------- the editor ----------
async function showEdit(id){
  const ED=$('ed');ED.hidden=false;
  let r=id?await get(id):null;const isNew=!r;
  if(!r)r={id:Date.now().toString(36)+Math.random().toString(36).slice(2,6),t:'',c:'',inst:'one',m:'4/4',key:'דו מז׳ור',ks:0,pk:0,bpm:90,notes:[],rh:[],lh:[],file:null,fileName:'',fileType:'',created:Date.now()};
  r.rh=r.rh||[];r.lh=r.lh||[];r.inst=r.inst||'one';
  let dur=1,dot=false,acc=null,chord=false,hand='rh',sel=-1,oct=4;
  const P=()=>r.inst==='piano';
  const lst=()=>P()?r[hand]:r.notes;let cur=lst().length;
  $('h1').textContent=isNew?'העלאת תווים':'עריכת תווים';$('back').hidden=false;
  ED.innerHTML=`<div class="step"><h2>1. הקובץ</h2>
<p class="hint">PDF או תמונה של התווים. הקובץ נשמר רק במכשיר הזה, ומוצג כאן כדי להקליד מולו.</p>
<label class="file"><input type="file" id="fIn" accept="application/pdf,image/*"><span id="fName">${r.fileName?E(r.fileName):'בחירת קובץ'}</span></label>
<p class="note">זיהוי אוטומטי של התווים מתוך הקובץ עוד לא זמין. בינתיים מקלידים אותם – למטה, תו אחרי תו.</p>
<div class="src" id="src" hidden></div></div>
<div class="step"><h2>2. פרטים</h2><div class="grid">
<label>שם<input id="fT" value="${E(r.t)}" placeholder="למשל: מינואט בסול" maxlength="80"></label>
<label>מי כתב<input id="fC" value="${E(r.c||'')}" placeholder="לא חובה" maxlength="80"></label>
<label>כלי<select id="fI"><option value="one"${P()?'':' selected'}>כלי אחד (מפתח סול)</option><option value="piano"${P()?' selected':''}>פסנתר – שתי ידיים</option></select></label>
<label>סולם<select id="fK">${KEYS.map(([k])=>`<option${k===r.key?' selected':''}>${k}</option>`).join('')}</select></label>
<label>משקל<select id="fM">${METERS.map(m=>`<option${m===r.m?' selected':''}>${m}</option>`).join('')}</select></label>
<label>קצב (פעמות בדקה)<input id="fB" type="number" min="30" max="240" value="${r.bpm}"></label>
<label id="pkL">אנקרוזה (פעמות לפני התיבה הראשונה)<input id="fP" type="number" min="0" max="8" step=".5" value="${r.pk||0}"></label>
</div></div>
<div class="step"><h2>3. התווים</h2>
<div class="pad">
<div class="row hands" role="group" aria-label="יד"><button type="button" class="seg" data-h="rh">יד ימין</button><button type="button" class="seg" data-h="lh">יד שמאל</button><button type="button" class="seg" id="chord" aria-pressed="false">+ לאקורד</button></div>
<div class="row" role="group" aria-label="אורך התו">${DUR.map(([v,l])=>`<button type="button" class="seg" data-d="${v}">${l}</button>`).join('')}<button type="button" class="seg" id="dot" aria-pressed="false">עם נקודה</button></div>
<div class="row" role="group" aria-label="סימן לתו הבא"><button type="button" class="seg" data-a="1">♯ דיאז</button><button type="button" class="seg" data-a="-1">♭ במול</button><button type="button" class="seg" data-a="0">♮ בקר</button>
<span class="sp"></span><button type="button" class="seg" data-o="-1" aria-label="אוקטבה נמוכה יותר">▼</button><span class="oct" id="oct"></span><button type="button" class="seg" data-o="1" aria-label="אוקטבה גבוהה יותר">▲</button></div>
<div class="kb" id="kb" dir="ltr"></div>
<div class="row"><button type="button" class="seg" id="rest">הפסקה</button><button type="button" class="seg" id="bk">מחיקה ⌫</button><span class="sp"></span><span class="pos" id="pos"></span></div>
</div>
<div class="chips" id="chips" dir="ltr" aria-label="התווים שהוקלדו"></div>
<p class="hint">לחיצה על תו ברשימה בוחרת אותו: הלחיצה הבאה על המקלדת מחליפה אותו, ו״מחיקה״ מוחקת אותו. סימן המפתח נכנס לבד – לוחצים על התו כמו שהוא כתוב.<span class="ponly"> בפסנתר מקלידים כל יד בנפרד; ״+ לאקורד״ מוסיף את הצליל הבא לתו האחרון.</span></p>
<details class="txt"><summary>עריכה כטקסט</summary><textarea id="code" dir="ltr" rows="4" spellcheck="false"></textarea><p class="hint" dir="rtl">כל תו: אות, סימן ואוקטבה, ואחר כך האורך ברבעים. למשל <code dir="ltr">G4 1,F#4 .5,A4 2 r1</code> (r = הפסקה אחרי התו)<span class="ponly">, ואקורד: <code dir="ltr">C4+E4+G4 2</code></span>.</p><p class="err" id="codeErr"></p></details>
<h2>תצוגה</h2><div class="sheet mono prev" id="prev"><p class="hint">התווים יופיעו כאן.</p></div>
</div>
<p class="acts"><a class="btn" id="done" href="#">לעמוד התווים ←</a><span class="saved" id="saved" aria-live="polite"></span></p>`;
  const kb=()=>{const W=[];for(let o=oct;o<=oct+1;o++)for(let l=0;l<7;l++)W.push([l,o]);W.push([0,oct+2]);
    $('kb').innerHTML=W.map(([l,o])=>{const a=ksAlt(r.ks,l);return `<button type="button" class="w" data-l="${l}" data-o="${o}"><span>${NM[l]}${a>0?'♯':a<0?'♭':''}</span></button>`}).join('')+
      W.slice(0,-1).map(([l,o],i)=>[0,1,3,4,5].includes(l)?`<button type="button" class="b" data-l="${l}" data-o="${o}" data-k="1" style="--i:${i}" aria-label="${r.ks<0?NM[(l+1)%7]+' במול':NM[l]+' דיאז'}"></button>`:'').join('');
    $('oct').textContent=`אוקטבה ${oct}–${oct+1}`;$('kb').style.setProperty('--n',W.length)};
  const pitch=(l,o,black)=>{let a=acc!==null?acc:ksAlt(r.ks,l);if(black){if(r.ks<0){l=(l+1)%7;a=-1}else a=1}return LET[l]+(a>0?'#':a<0?'b':'')+o};
  const mark=()=>{ED.querySelectorAll('[data-d]').forEach(b=>b.classList.toggle('on',+b.dataset.d===dur));$('dot').classList.toggle('on',dot);$('dot').setAttribute('aria-pressed',dot);
    ED.querySelectorAll('[data-a]').forEach(b=>b.classList.toggle('on',acc!==null&&+b.dataset.a===acc));ED.querySelectorAll('[data-h]').forEach(b=>b.classList.toggle('on',b.dataset.h===hand));
    $('chord').classList.toggle('on',chord);$('chord').setAttribute('aria-pressed',chord);ED.classList.toggle('isp',P());$('pkL').hidden=P()};
  let T0=null,pt=0;
  const draw=async()=>{if(!total(r)){$('prev').innerHTML='<p class="hint">התווים יופיעו כאן.</p>';return}
    try{if(P()){await pianoReady();const B=pbars(r);$('prev').innerHTML=`<div class="wide nt">${psheet(r,B,4,520)}</div><div class="narrow nt">${psheet(r,B,2,330)}</div>`}
      else{const T=await tavli(),s=song(T,r);$('prev').innerHTML=`<div class="wide nt">${T.sheet(s,4,520)}</div><div class="narrow nt">${T.sheet(s,2,330)}</div>`}}
    catch(e){$('prev').innerHTML='<p class="err">אי אפשר לצייר את התווים – כדאי לבדוק את הטקסט.</p>'}};
  const chips=()=>{const bq=barQ(r.m),N=lst();let q=-(P()?0:r.pk||0),h='';
    N.forEach((x,i)=>{if(i===cur&&sel<0)h+='<i class="cur"></i>';
      h+=`<button type="button" class="ch${i===sel?' on':''}" data-i="${i}">${pname(x.p)}<small>${fmt(x.b)}${x.r?' +'+fmt(x.r):''}</small></button>`;q+=x.b+(x.r||0);
      if(q>1e-6&&Math.abs(q/bq-Math.round(q/bq))<1e-6&&i<N.length-1)h+='<span class="bl"></span>'});
    if(cur===N.length&&sel<0)h+='<i class="cur"></i>';$('chips').innerHTML=h;
    const tot=N.reduce((a,x)=>a+x.b+(x.r||0),0)-(P()?0:r.pk||0),bars=Math.floor(tot/bq+1e-6),left=+(tot-bars*bq).toFixed(3);
    $('pos').textContent=(P()?(hand==='rh'?'יד ימין: ':'יד שמאל: '):'')+(N.length?`${bars} תיבות מלאות${left>1e-6?` + ${fmt(left)} פעמות`:''}`:'עוד אין תווים')};
  const save=()=>{clearTimeout(T0);T0=setTimeout(async()=>{r.updated=Date.now();await put(r);$('saved').textContent='נשמר במכשיר';setTimeout(()=>$('saved').textContent='',1500)},300)};
  const code=()=>{$('code').value=nstr(r,lst());$('codeErr').textContent=''};
  const changed=fromCode=>{chips();if(!fromCode)code();clearTimeout(pt);pt=setTimeout(draw,120);$('done').href='?s='+r.id;if(total(r)||r.t||r.file)save()};
  const len=()=>dot?dur*1.5:dur;
  const add=p=>{const N=lst();
    if(chord&&P()&&(sel>=0||cur>0)){const x=N[sel>=0?sel:cur-1];if(!x.p.split('+').includes(p))x.p=x.p+'+'+p}
    else{const x={p,b:len(),r:0};if(sel>=0){x.r=N[sel].r||0;N[sel]=x;cur=sel+1;sel=-1}else{N.splice(cur,0,x);cur++}dot=false}
    acc=null;mark();changed()};
  ED.onclick=e=>{const t=e.target.closest('button');if(!t)return;const N=lst();
    if(t.dataset.d){dur=+t.dataset.d;mark();return}
    if(t.id==='dot'){dot=!dot;mark();return}
    if(t.id==='chord'){chord=!chord;mark();return}
    if(t.dataset.h){hand=t.dataset.h;sel=-1;cur=lst().length;oct=hand==='lh'?2:4;chord=false;kb();mark();chips();code();return}
    if(t.dataset.a!==undefined){const a=+t.dataset.a;acc=acc===a?null:a;mark();return}
    if(t.dataset.o&&!t.dataset.l){oct=Math.max(1,Math.min(5,oct+ +t.dataset.o));kb();return}
    if(t.dataset.l!==undefined){add(pitch(+t.dataset.l,+t.dataset.o,!!t.dataset.k));return}
    if(t.id==='rest'){const i=sel>=0?sel:cur-1;if(i<0)return;N[i].r=+((N[i].r||0)+len()).toFixed(3);dot=false;mark();changed();return}
    if(t.id==='bk'){if(sel>=0){N.splice(sel,1);cur=sel;sel=-1}else if(cur>0){const x=N[cur-1];if(x.r)x.r=0;else if(x.p.includes('+'))x.p=x.p.split('+').slice(0,-1).join('+');else{N.splice(cur-1,1);cur--}}changed();return}
    if(t.classList.contains('ch')){const i=+t.dataset.i;sel=sel===i?-1:i;if(sel<0)cur=i+1;chips();return}};
  $('code').oninput=()=>{const out=[];let bad='';$('code').value.split(',').map(x=>x.trim()).filter(Boolean).forEach(x=>{const m=/^([A-G](?:#|b)?\d(?:\+[A-G](?:#|b)?\d)*)\s+(\d*\.?\d+)(?:\s+r(\d*\.?\d+))?$/.exec(x);
      if(!m||!(+m[2]>0)||(!P()&&m[1].includes('+'))){bad=bad||x;return}out.push({p:m[1],b:+m[2],r:m[3]?+m[3]:0})});
    $('codeErr').textContent=bad?`לא הבנתי: "${bad}"`:'';if(!bad){const N=lst();N.splice(0,N.length,...out);cur=out.length;sel=-1;changed(true)}};
  const meta=()=>{r.t=$('fT').value.trim();r.c=$('fC').value.trim();r.key=$('fK').value;r.ks=KEYS.find(k=>k[0]===r.key)[1];r.m=$('fM').value;
    const wasP=P();r.inst=$('fI').value;if(P()&&!wasP&&!r.rh.length&&r.notes.length){r.rh=r.notes.map(x=>({...x}))}   // switching to piano: the notes so far become the right hand
    if(!P()&&wasP&&!r.notes.length&&r.rh.length)r.notes=r.rh.map(x=>({...x,p:x.p.split('+').sort((a,b)=>midi(b)-midi(a))[0]}));
    if(wasP!==P()){hand='rh';oct=4;sel=-1;cur=lst().length}
    r.bpm=Math.max(30,Math.min(240,+$('fB').value||90));r.pk=Math.max(0,+$('fP').value||0);kb();mark();changed()};
  ['fT','fC','fI','fK','fM','fB','fP'].forEach(i=>$(i).addEventListener(/^f[IKM]$/.test(i)?'change':'input',meta));
  const showSrc=async()=>{const S=$('src');if(!r.file){S.hidden=true;return}S.hidden=false;S.innerHTML='';
    if(r.fileType==='application/pdf'){S.innerHTML='<p class="hint">טוען את ה־PDF…</p>';try{await pdfInto(S,r.file)}catch(e){S.innerHTML='<p class="err">לא הצלחתי להציג את ה־PDF.</p>'}}
    else{const im=new Image();im.alt='התווים שהועלו';im.src=URL.createObjectURL(r.file);S.appendChild(im)}};
  $('fIn').onchange=async()=>{const f=$('fIn').files[0];if(!f)return;if(f.size>25e6){alert('הקובץ גדול מדי (עד 25MB).');return}
    r.file=f;r.fileName=f.name;r.fileType=f.type;$('fName').textContent=f.name;if(!r.t){r.t=f.name.replace(/\.[^.]+$/,'');$('fT').value=r.t}showSrc();changed()};
  $('done').onclick=async e=>{e.preventDefault();if(P()?!r.rh.length:!r.notes.length){alert(P()?'עוד אין תווים ביד ימין.':'עוד אין תווים.');return}clearTimeout(T0);r.updated=Date.now();await put(r);location.href='?s='+r.id};
  document.addEventListener('keydown',e=>{if(ED.hidden||/input|textarea|select/i.test(e.target.tagName))return;if(e.key==='Backspace'){e.preventDefault();$('bk').click()}});
  kb();mark();chips();code();showSrc();draw();
}
// PDF pages as pictures (pdf.js, loaded only when a PDF is shown)
async function pdfInto(box,blob){
  if(!window.pdfjsLib)await new Promise((ok,no)=>{const s=document.createElement('script');s.src='../vendor/pdfjs/pdf.min.js';s.onload=ok;s.onerror=no;document.head.appendChild(s)});
  pdfjsLib.GlobalWorkerOptions.workerSrc='../vendor/pdfjs/pdf.worker.min.js'   // pdf.js 3.11.174 (Apache-2.0), kept here so it doesn't depend on another site;
  const doc=await pdfjsLib.getDocument({data:await blob.arrayBuffer()}).promise;box.innerHTML='';
  for(let i=1;i<=Math.min(doc.numPages,12);i++){const pg=await doc.getPage(i),vp=pg.getViewport({scale:1.6}),c=document.createElement('canvas');c.width=vp.width;c.height=vp.height;
    c.setAttribute('aria-label',`עמוד ${i}`);box.appendChild(c);await pg.render({canvasContext:c.getContext('2d'),viewport:vp}).promise}}

// ---------- the song page ----------
async function showView(id){
  const r=await get(id);if(!r){location.replace('./');return}
  $('view').hidden=false;document.title=`${r.t||'התווים שלי'} – התווים שלי | רה דיאז`;
  $('h1').textContent=(r.t||'בלי שם')+' – תווים';$('back').hidden=false;$('editL').hidden=false;$('credit').textContent=r.c?r.c+' · ':'';$('keyName').textContent=r.key;$('meterName').textContent=r.m;
  $('editLink').href='./#edit/'+encodeURIComponent(r.id);$('sheet').setAttribute('aria-label','התווים של '+(r.t||'השיר'));
  const NOTES=P_(r)?[...r.rh,...r.lh]:r.notes;
  const used=[...new Map(NOTES.flatMap(x=>x.p.split('+')).map(p=>{const q=parseP(p);return [q.l*3+q.a+1,pname(p,false)]})).entries()].sort((a,b)=>a[0]-b[0]).map(x=>x[1]);
  $('noteNames').innerHTML=used.join(' · ');
  let first,MORE,page;
  if(P_(r)){   // piano: two staves, like the Gymnopédie page (main.pno hides colours / names / tabs)
    await pianoReady();const B=pbars(r),S=(per,W)=>psheet(r,B,per,W),pl=pplay(B,barQ(r.m));document.querySelector('main').classList.add('pno');
    const w=S(4,520),n=S(2,330);
    first=`<div class="kv" data-k=""><div class="wide nt">${w}</div><div class="narrow nt">${n}</div><div class="prt nt">${S(6,800)}</div></div>`;
    MORE={'more.html':`<div class="kv" data-k=""><div class="wide nt">${w}</div><div class="narrow nt">${n}</div><div class="wide tb" data-feature="tabs"></div><div class="narrow tb" data-feature="tabs"></div></div>`,
      'more-z.html':`<div class="kz" data-k="">`+[[8,940],[6,720],[5,620]].map(([a,b])=>`<div class="s${a} nt">${S(a,b)}</div><div class="s${a} tb" data-feature="tabs"></div>`).join('')+`<div class="s3 nt">${S(3,430)}</div><div class="s1 nt">${S(1,230)}</div><div class="s3 tb" data-feature="tabs"></div><div class="s1 tb" data-feature="tabs"></div></div>`};
    page={pk:0,seq:null,notes:pl.notes,pn:pl.pn,mt:pl.mt,oq:pl.oq,end:pl.end}}
  else{const T=await tavli(),s=song(T,r),S=(...a)=>T.sheet(s,...a);
    const n2=S(2,330),n2n=S(2,330,false,true),nar=n2n!==n2?`<div class="narrow nt wn">${n2}</div><div class="narrow nt xn">${n2n}</div>`:`<div class="narrow nt">${n2}</div>`;
    first=`<div class="kv" data-k=""><div class="wide nt">${S()}</div>${nar}</div>`;
    MORE={'more.html':`<div class="kv" data-k=""><div class="wide nt">${S()}</div>${nar}<div class="wide tb" data-feature="tabs">${S(4,520,true)}</div><div class="narrow tb" data-feature="tabs">${S(2,330,true)}</div></div>`,
      'more-z.html':`<div class="kz" data-k=""><div class="s8 nt">${S(8,940)}</div><div class="s8 tb" data-feature="tabs">${S(8,940,true)}</div><div class="s6 nt">${S(6,720)}</div><div class="s6 tb" data-feature="tabs">${S(6,720,true)}</div><div class="s5 nt">${S(5,620)}</div><div class="s5 tb" data-feature="tabs">${S(5,620,true)}</div><div class="s3 nt">${S(3,430)}</div><div class="s1 nt">${S(1,230)}</div><div class="s3 tb" data-feature="tabs">${S(3,430,true)}</div><div class="s1 tb" data-feature="tabs">${S(1,230,true)}</div></div>`};
    page={pk:r.pk||0,seq:s.seq||null,notes:r.notes.map(x=>[midi(x.p),+(x.b+(x.r||0)).toFixed(3)])}}
  $('sheet').innerHTML=first;
  const F=window.fetch.bind(window);window.fetch=(u,o)=>typeof u==='string'&&u.startsWith('mine:')?Promise.resolve(new Response(MORE[u.slice(5)]||'',{status:MORE[u.slice(5)]?200:404,headers:{'Content-Type':'text/html'}})):F(u,o);
  window.PAGE={id:'mine-'+r.id,bpm:r.bpm||90,meter:r.m,bar:null,bs:null,kd:{},k0:'',sh:0,lv:{f:''},mm:1,p2:1,jp:1,root:'../../../',game:'../../',...FLAGS,...page,more:'mine:more.html'};
  if(r.file){$('origBox').hidden=false;$('origBox').addEventListener('toggle',async function f(){if(!$('origBox').open)return;$('origBox').removeEventListener('toggle',f);
    if(r.fileType==='application/pdf')await pdfInto($('orig'),r.file).catch(()=>$('orig').innerHTML='<p class="err">לא הצלחתי להציג את ה־PDF.</p>');else{const im=new Image();im.alt='הקובץ המקורי';im.src=URL.createObjectURL(r.file);$('orig').appendChild(im)}})}
  const sc=document.createElement('script');sc.src=SONGJS;document.body.appendChild(sc);
}

const route=()=>{const q=new URLSearchParams(location.search).get('s');['mine','ed','view','back','editL'].forEach(i=>$(i).hidden=true);
  if(q&&!location.hash.startsWith('#edit/'))return showView(q);
  const h=location.hash;if(h==='#new')return showEdit(null);if(h.startsWith('#edit/'))return showEdit(decodeURIComponent(h.slice(6)));return showList()};
window.addEventListener('hashchange',()=>{if(new URLSearchParams(location.search).get('s')&&!location.hash.startsWith('#edit/'))location.reload();else route()});
if(!window.indexedDB){$('mine').hidden=false;$('mine').innerHTML='<p>הדפדפן הזה לא מאפשר לשמור תווים במכשיר.</p>';}else route();
})();
