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
ACCT.auto();
// shared by the song pages and the songs list: the list of songs, the side list ("השיר הבא / שירים נוספים") chosen for this visitor,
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
