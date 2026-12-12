// shared by the song pages and the songs list: the list of songs, the side list ("השיר הבא / שירים נוספים") chosen for this visitor,
// and "השירים שלי" - the songs this visitor played, kept on this device only (localStorage). Built by dev/song_pages.py - don't edit by hand.
// ---- general settings (⚙ in the top bar, Mali 12.12): one sheet for the whole site + the game's sound, kept on this device (localStorage).
// Each choice is written at once and announced with a 'rediez:set' event, so an open song page follows it (song.js).
(()=>{
const G=document.getElementById('gear');if(!G)return;
const rd=k=>{try{return localStorage.getItem(k)}catch(e){return null}},wr=(k,v)=>{try{if(v==='')localStorage.removeItem(k);else localStorage.setItem(k,v)}catch(e){}};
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
  '<p class="foot">נשמר במכשיר הזה.</p></div>';
document.body.appendChild(V);
const C=V.firstElementChild,DEF=Object.fromEntries(ROWS.flatMap(r=>r[1]).map(r=>[r[0],r[4]]));
const cur=k=>{const v=rd(k);return v===null||!V.querySelector(`[data-k="${k}"][data-v="${v}"]`)?DEF[k]:v};
const paint=()=>V.querySelectorAll('[data-k]').forEach(b=>b.setAttribute('aria-pressed',cur(b.dataset.k)===b.dataset.v));
V.addEventListener('click',e=>{const b=e.target.closest('[data-k]');if(!b)return;const k=b.dataset.k,v=b.dataset.v;wr(k,v);paint();
  document.dispatchEvent(new CustomEvent('rediez:set',{detail:{k,v}}))});
let back=null;
const open=()=>{back=document.activeElement;paint();V.hidden=false;V.scrollTop=0;G.setAttribute('aria-expanded','true');document.documentElement.style.overflow='hidden';C.querySelector('.setX').focus()};
const close=()=>{if(V.hidden)return;V.hidden=true;G.setAttribute('aria-expanded','false');document.documentElement.style.overflow='';if(back&&back.focus)back.focus()};
G.addEventListener('click',()=>V.hidden?open():close());C.querySelector('.setX').addEventListener('click',close);
V.addEventListener('pointerdown',e=>{if(e.target===V)close()});
addEventListener('keydown',e=>{if(V.hidden)return;if(e.key==='Escape'){e.preventDefault();close();return}
  if(e.key==='Tab'){const f=[...C.querySelectorAll('button')],a=f[0],z=f[f.length-1];if(e.shiftKey&&document.activeElement===a){e.preventDefault();z.focus()}else if(!e.shiftKey&&document.activeElement===z){e.preventDefault();a.focus()}}});
})();
(()=>{
const SONGS=[["adon-haslichot", "אדון הסליחות", "ראש השנה", "#e5483f", 13.1], ["ein-adir", "אין אדיר", "סוכות ושמחת תורה", "#3fae5a", 14.5], ["maoz-tzur", "מעוז צור", "חנוכה", "#2fa6d8", 22.7], ["yemei-hahanukkah", "ימי החנוכה", "חנוכה", "#2fa6d8", 12.2], ["lichvod-hahanukkah", "לכבוד החנוכה", "חנוכה", "#2fa6d8", 12.4], ["hava-narima", "הבה נרימה", "חנוכה", "#2fa6d8", 19.5], ["hanukkah-hanukkah", "חנוכה חנוכה", "חנוכה", "#2fa6d8", 9.3], ["hanerot-halalu", "הנרות הללו", "חנוכה", "#2fa6d8", 15.1], ["sevivon", "סביבון", "חנוכה", "#2fa6d8", 15.8], ["mi-yemalel", "מי ימלל", "חנוכה", "#2fa6d8", 22.1], ["mishenichnas-adar", "משנכנס אדר", "פורים", "#e35d9c", 15.3], ["chag-purim", "חג פורים", "פורים", "#e35d9c", 11.8], ["ma-nishtana", "מה נשתנה", "פסח", "#4caf8a", 16.4], ["echad-mi-yodea", "אחד מי יודע", "פסח", "#4caf8a", 24.7], ["dayenu", "דיינו", "פסח", "#4caf8a", 15.9], ["hine-ma-tov", "הנה מה טוב", "שבת ושמחות", "#7e57c2", 11.9], ["happy-birthday", "יום הולדת שמח", "שבת ושמחות", "#7e57c2", 20.2], ["hava-nagila", "הבה נגילה", "שבת ושמחות", "#7e57c2", 26.1], ["ode-to-joy", "שיר השמחה", "מוזיקה קלאסית", "#b08d57", 8.8], ["brahms-lullaby", "שיר ערש של ברהמס", "מוזיקה קלאסית", "#b08d57", 16.5], ["fur-elise", "לאליזה", "מוזיקה קלאסית", "#b08d57", 21.7], ["minuet-in-g", "מינואט בסול", "מוזיקה קלאסית", "#b08d57", 25.9], ["eine-kleine-nachtmusik", "מוזיקה לילית קטנה", "מוזיקה קלאסית", "#b08d57", 16.1], ["canon-in-d", "הקנון", "מוזיקה קלאסית", "#b08d57", 10.5], ["morning-mood", "בוקר", "מוזיקה קלאסית", "#b08d57", 28.1], ["largo-new-world", "לרגו – מהעולם החדש", "מוזיקה קלאסית", "#b08d57", 23.5], ["hall-of-the-mountain-king", "בהיכלו של מלך ההרים", "מוזיקה קלאסית", "#b08d57", 18.4], ["can-can", "קאנקאן", "מוזיקה קלאסית", "#b08d57", 16.2], ["spring", "האביב", "מוזיקה קלאסית", "#b08d57", 20.0], ["gymnopedie-1", "גימנופדי מס׳ 1", "מוזיקה קלאסית", "#b08d57", 34.0], ["frere-jacques", "אחי יעקב", "", "#f28c28", 12.4]];   // [id, title, holiday, colour, difficulty], in the list page's order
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
