// shared by the song pages and the songs list: the list of songs, the side list ("השיר הבא / שירים נוספים") chosen for this visitor,
// and "השירים שלי" - the songs this visitor played, kept on this device only (localStorage). Built by dev/song_pages.py - don't edit by hand.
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
