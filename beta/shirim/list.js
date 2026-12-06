// shared by every song page: the list of songs, and the side list "השיר הבא / שירים נוספים" chosen for this visitor.
// Built by dev/song_pages.py from songs.js + song_pages.json - don't edit by hand.
(()=>{
const SONGS=[["adon-haslichot", "אדון הסליחות", "ראש השנה", "#e5483f", 11.2], ["ein-adir", "אין אדיר", "סוכות ושמחת תורה", "#3fae5a", 10.8], ["maoz-tzur", "מעוז צור", "חנוכה", "#2fa6d8", 11.9], ["yemei-hahanukkah", "ימי החנוכה", "חנוכה", "#2fa6d8", 10.6], ["lichvod-hahanukkah", "לכבוד החנוכה", "חנוכה", "#2fa6d8", 9.4], ["hava-narima", "הבה נרימה", "חנוכה", "#2fa6d8", 14.0], ["hanukkah-hanukkah", "חנוכה חנוכה", "חנוכה", "#2fa6d8", 8.1], ["hanerot-halalu", "הנרות הללו", "חנוכה", "#2fa6d8", 9.1], ["sevivon", "סביבון", "חנוכה", "#2fa6d8", 10.5], ["mi-yemalel", "מי ימלל", "חנוכה", "#2fa6d8", 17.2], ["mishenichnas-adar", "משנכנס אדר", "פורים", "#e35d9c", 8.0], ["hine-ma-tov", "הנה מה טוב", "שבת ושמחות", "#7e57c2", 10.7], ["ode-to-joy", "שיר השמחה", "", "#f28c28", 5.8]];   // [id, title, holiday, colour, difficulty], in the list page's order
const box=document.querySelector('.more[data-me]');if(!box)return;
const me=box.dataset.me,href=id=>box.dataset.href.replace('ID',id),I=SONGS.findIndex(s=>s[0]===me);if(I<0)return;
// songs this visitor already opened (on this device)
let seen={};try{seen=JSON.parse(localStorage.getItem('rediez-seen')||'{}')}catch(e){}
seen[me]=Date.now();try{localStorage.setItem('rediez-seen',JSON.stringify(seen))}catch(e){}
const S=SONGS[I],H=S[2],fresh=s=>!seen[s[0]],shuffle=a=>{for(let i=a.length-1;i>0;i--){const j=Math.random()*(i+1)|0;[a[i],a[j]]=[a[j],a[i]]}return a};
// the next song: the next one in the list that this visitor hasn't opened yet (or simply the next one)
const after=[...SONGS.slice(I+1),...SONGS.slice(0,I)],next=after.find(fresh)||after[0];
const others=SONGS.filter(s=>s!==S&&s!==next);
// the same holiday: new ones first, in a different order each visit
const same=H?[...shuffle(others.filter(s=>s[2]===H&&fresh(s))),...shuffle(others.filter(s=>s[2]===H&&!fresh(s)))].slice(0,3):[];
// more songs: other holidays, new ones first, then the nearest in difficulty to this song
const near=s=>Math.round(Math.abs(s[4]-S[4])/2);   // difficulty, in rough steps (so similar songs still mix)
const rest=shuffle(others.filter(s=>!same.includes(s)))
  .sort((a,b)=>((a[2]===H)-(b[2]===H))||(fresh(b)-fresh(a))||(near(a)-near(b))).slice(0,Math.max(2,4-same.length));
const E=t=>t.replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const a=(s,c='')=>`<a class="ms${c}" href="${href(s[0])}" style="--c:${s[3]}"><b>${E(s[1])}</b></a>`;
box.firstElementChild.innerHTML='<h2>השיר הבא</h2><div class="ml">'+a(next,' next')+'</div>'+
  (same.length?`<h3>שירים נוספים ל${E(H)}</h3><div class="ml">`+same.map(x=>a(x)).join('')+'</div>':'')+
  '<h3>שירים נוספים</h3><div class="ml">'+rest.map(x=>a(x)).join('')+'</div>';
})();
