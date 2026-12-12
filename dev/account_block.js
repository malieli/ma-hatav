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
