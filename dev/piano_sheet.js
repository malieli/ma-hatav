// pianoSVG: two staves (right hand in treble, left hand in bass) for piano pieces — Mali 10.12, Satie's Gymnopédie No. 1 first.
// bars = [{rh:[voiceUp,voiceDown], lh:[voiceUp,voiceDown]}], voice = [{p:['F#4','D4'] or [] for a rest, d:beats, t:tie to the next}]
// o = {per: bars per line, W: width px, ks: key signature (+2 = two sharps), m: '3/4', tempo: 'Lent et douloureux', MG: glyphs}
function pianoSVG(bars,o){
  let marks=o.marks||[];if(!Array.isArray(bars)){marks=bars.marks||[];bars=bars.bars}   // {bars, marks}: marks = dynamics + slurs, apart from the notes (dev/pieces/piece.py)
  bars=bars.map(b=>({...b}));marks.filter(m=>m.t==='dyn').forEach(m=>{const b=bars[m.at[0]-1];if(b)b.dyn=m.v});
  const SLURS=marks.filter(m=>m.t==='slur'),HAIRS=marks.filter(m=>m.t==='cresc'||m.t==='dim');   // every mark carries class mk: the page's 'סימני ביצוע' switch hides them
  const MG=o.MG,per=o.per||4,W=o.W||520,ks=o.ks||0,[mn,md]=(o.m||'4/4').split('/').map(Number),barLen=mn*4/md;
  const MID=o.style==='mid',SITE=o.style==='site'||MID,sp=MID?8.2:SITE?10:(o.sp||7),K=sp/250,INK='#1f2340',LINE='#1f2340',LW=MID?1.1:SITE?1.3:.9,BW=MID?1.2:SITE?1.3:1.1,SW=MID?1.15:SITE?1.2:1.1;   // mid = between the two (Mali 10.12)   // site = the song pages' look (sheetSVG: space 10, lines 1.3)
  const NOTE_COL=['#e5483f','#f28c28','#f2c21b','#3fae5a','#2fa6d8','#7e57c2','#e35d9c'],NM=['דו','רה','מי','פה','סול','לה','סי'];   // the game's colours and names — on the melody only (Mali 10.12)
  const tieIn={};   // per voice: pitches that arrive tied from the previous note (drawn dark, no name: the melody marker counts only the notes you play)
  const f=v=>Math.round(v*10)/10;
  const LET='CDEFGAB',PC=[0,2,4,5,7,9,11];
  const parse=n=>{const m=/^([A-G])(#|b)?(\d)$/.exec(n);return {d:LET.indexOf(m[1])+7*(+m[3]-4),a:m[2]==='#'?1:m[2]==='b'?-1:0,l:LET.indexOf(m[1]),o:+m[3]}};
  const SH=[3,0,4,1,5,2,6],FL=[6,2,5,1,4,0,3];   // letters (C=0) of sharps / flats in key-signature order
  const ksAlt=l=>ks>0&&SH.slice(0,ks).includes(l)?1:ks<0&&FL.slice(0,-ks).includes(l)?-1:0;
  // staff geometry inside one system (y down): treble top line at T, bass top line at B
  const top=o.names?6.4*sp:HAIRS.length?8.3*sp:SLURS.length?6.2*sp:o.tempo?4.4*sp:3.2*sp,T=top,TB=T+4*sp,B=TB+6.5*sp,BB=B+4*sp,H=BB+(o.names?6.6:5.2)*sp;
  const yT=d=>TB-(d-2)*sp/2, yB=d=>BB-(d+10)*sp/2;   // d: C4 = 0; treble bottom line E4 = 2, bass bottom line G2 = -10
  const lines=[];for(let i=0;i<bars.length;i+=per)lines.push(bars.slice(i,i+per).map((b,k)=>({...b,no:i+k})));
  const gl=(k,x,y,sx=1,sy=1,c=INK,cl='')=>`<path${cl?` class="${cl}"`:''} d="${MG[k].p}" fill="${c}" transform="translate(${f(x)} ${f(y)}) scale(${f(K*sx*1000)/1000} ${-f(K*sy*1000)/1000})"/>`;
  const gw=k=>MG[k].w*K;
  const ln=(x1,y1,x2,y2,w=1,c=LINE)=>`<line x1="${f(x1)}" y1="${f(y1)}" x2="${f(x2)}" y2="${f(y2)}" stroke="${c}" stroke-width="${w}"/>`;
  const HW=MG.nhBlack.w*K;   // note-head width
  // where each bar starts in quarters from the beginning (for the listening marker)
  let q0=0;const barQ=bars.map(()=>{const q=q0;q0+=barLen;return q});
  // ties into the next line: remember open ties per staff
  const out=[];let pending=[];
  lines.forEach((L,li)=>{
    let s='';const first=li===0;
    const keyW=Math.abs(ks)*1.05*sp,clefW=gw('gClef')+.9*sp,tsW=first?2.3*sp:0;
    const x0=1.6*sp,xs=x0+clefW+keyW+tsW+.9*sp,xe=W-1;
    const bw=(xe-xs)/per;
    // staves
    [T,B].forEach(t=>{for(let i=0;i<5;i++)s+=ln(x0,t+i*sp,xs+bw*L.length,t+i*sp,LW)});
    // brace + system line
    s+=gl('brace',x0-1.7*sp,BB,2.4,(BB-T)/(4*sp));
    s+=ln(x0,T,x0,BB,1.2);
    // clefs, key, time
    s+=gl('gClef',x0+.45*sp,T+3*sp);s+=gl('fClef',x0+.35*sp,B+sp);
    const kx=x0+.45*sp+clefW;
    const KT=ks>0?[10,7,11,8,5,9,6]:[6,9,5,8,4,7,3],KB=KT.map(d=>d-14);
    for(let i=0;i<Math.abs(ks);i++){const g=ks>0?'sharp':'flat',x=kx+i*1.05*sp;s+=gl(g,x,yT(KT[i]));s+=gl(g,x,yB(KB[i]))}
    if(first){const tx=kx+keyW+.4*sp,num=(t,y)=>{let x=tx;[...String(t)].forEach(c=>{s+=gl('t'+c,x,y);x+=gw('t'+c)})};
      [[T,yT],[B,yB]].forEach(([t])=>{num(mn,t+sp);num(md,t+3*sp)})}
    if(SITE&&!first)s+=`<text x="${f(x0+1)}" y="${f(T-.9*sp)}" font-size="11" font-style="italic" font-family="'Times New Roman',Georgia,serif" fill="${INK}">${L[0].no+1}</text>`;
    if(first&&o.tempo)s+=`<text x="${f(xs-1.5*sp)}" y="${f(T-1.6*sp)}" font-family="Georgia,serif" font-weight="bold" font-style="italic" font-size="${f(1.55*sp)}" fill="${INK}" text-anchor="start" direction="ltr">${o.tempo}</text>`;
    const heads=[],BX={};   // for ties: {staff,voice,bar,ev,pitch,x,y}
    L.forEach((bar,bi)=>{
      const bx=xs+bi*bw,last=bar.no===bars.length-1;
      // bar line (through both staves)
      const dots=(x)=>[T,B].forEach(t=>[1.5,2.5].forEach(k=>s+=`<circle cx="${f(x)}" cy="${f(t+k*sp)}" r="${f(.24*sp)}" fill="${INK}"/>`));
      if(bar.rep===':|'){s+=`<rect x="${f(bx+bw-2)}" y="${f(T)}" width="2.6" height="${f(BB-T)}" fill="${LINE}"/>`;s+=ln(bx+bw-4.4,T,bx+bw-4.4,BB,1);dots(bx+bw-4.4-.75*sp)}   // repeat back (Mali 11.12, minuet)
      else if(last){s+=ln(bx+bw-3.2,T,bx+bw-3.2,BB,1);s+=`<rect x="${f(bx+bw-2)}" y="${f(T)}" width="2.6" height="${f(BB-T)}" fill="${LINE}"/>`}
      else s+=ln(bx+bw,T,bx+bw,BB,BW);
      if(bar.rep==='|:'&&bar.no>0){const rx=bi===0?xs-.2*sp:bx;s+=`<rect x="${f(rx)}" y="${f(T)}" width="2.6" height="${f(BB-T)}" fill="${LINE}"/>`;s+=ln(rx+4.4,T,rx+4.4,BB,1);dots(rx+4.4+.75*sp)}
      // columns: every onset in the bar, with room for accidentals
      const ons=new Set([0]);['rh','lh'].forEach(h=>bar[h].forEach(v=>{let t=0;v.forEach(e=>{ons.add(+t.toFixed(3));t+=e.d})}));
      const accAt=new Set();
      const state={rh:{},lh:{}};
      const OL=[...ons].sort((a,b)=>a-b);
      const DENSE=['rh','lh'].some(h=>bar[h].some(v=>v.some(e=>e.d<1-1e-6)));   // only bars with eighths need it (the Gymnopédie stays as approved)
      const accT=new Set();{const st={};['rh','lh'].forEach(h=>bar[h].forEach(v=>{let t=0;v.forEach(e=>{e.p.forEach(n=>{const q=parse(n),k=h+q.l+'_'+q.o,cur=k in st?st[k]:ksAlt(q.l);if(q.a!==cur)accT.add(+t.toFixed(3));st[k]=q.a});t+=e.d})}))}
      const GW=OL.map((t,i)=>29+14*Math.sqrt((OL[i+1]??barLen)-t)+((DENSE&&OL[i+1]!=null&&accT.has(OL[i+1]))?30:0)),GT=GW.reduce((a,b)=>a+b,0);   // a sign on the next note: a little more room before it (minuet bar 21)
      const RS=bar.rep==='|:'&&bar.no>0?1.3*sp:0,RE=bar.rep===':|'?1*sp:0;   // room for the repeat dots
      const xAt=SITE?t=>{let x=bx+1.4*sp+RS;for(let i=0;i<OL.length&&OL[i]<t-1e-6;i++)x+=GW[i]/GT*(bw-2.4*sp-RS-RE);return x}:t=>bx+1.6*sp+RS+(t/barLen)*(bw-2.6*sp-RS-RE);
      BX[bar.no]=xAt;
      OL.forEach(t=>s+=`<rect class="on" x="${f(xAt(t))}" y="${f(T)}" width="${f(HW)}" height="1" fill="none"/>`);   // one per beat that sounds (either hand): the listening marker walks these (Mali 10.12)
      if(bar.dyn){const dw=[...bar.dyn].reduce((a,c)=>a+gw(c==='f'?'dynF':'dynP')*.82,0);let dx=Math.max(bx+.6*sp,xAt(Math.min(1,barLen))-dw-.7*sp);const dy=TB+(B-TB)*.62;[...bar.dyn].forEach(c=>{const g=c==='f'?'dynF':'dynP';s+=gl(g,dx,dy,1,1,INK,'mk');dx+=gw(g)*.82})}   // pp / p / f between the staves, as in the original (Mali 10.12)   // dynamics end just before beat 2, clear of the stems
      s+=`<g class="col" data-q="${barQ[bar.no]}" data-x="${f(bx)}" data-w="${f(bw)}"></g>`;
      ['rh','lh'].forEach(h=>{
        const yy=h==='rh'?yT:yB,mid=h==='rh'?6:-6,stT=h==='rh'?T:B,stB=h==='rh'?TB:BB;
        const empty=v=>v.every(e=>!e.p.length);
        bar[h].forEach((v,vi)=>{
          if(empty(v)&&(vi===1&&h==='rh'||vi===0&&h==='lh'))return;   // the second voice disappears when it has nothing in this bar
          const other=bar[h][1-vi],alone=empty(other);
          // beams (Mali 11.12, Minuet in G with both hands): eighths/sixteenths inside the same beat are joined, as in the game (6/8 etc.: beat = dotted quarter)
          const U=md===8&&mn%3===0?1.5:1,gOf=[],GR=[];
          if(v.some(e=>e.bm)){let cur=null;v.forEach((e,i)=>{if(e.bm===1)cur=[];if(cur){cur.push(i);gOf[i]=cur}if(e.bm===2){if(cur.length>1)GR.push(cur);cur=null}})}   // the source's own beams (Minuet: four eighths under one beam)
          else{let tt=0,cur=null;const close=()=>{if(cur&&cur.length>1)GR.push(cur);else if(cur)cur.forEach(i=>gOf[i]=undefined);cur=null};
            v.forEach((e,i)=>{const beat=Math.floor((tt+1e-6)/U),inBeat=e.p.length&&e.d<1&&Math.floor((tt+e.d-1e-6)/U)===beat;
              if(inBeat){if(cur&&cur.beat===beat)cur.push(i);else{close();cur=[i];cur.beat=beat}gOf[i]=cur}else close();tt+=e.d});close()}
          const GUP=new Map(),GN=new Map();GR.forEach(g=>{let u=vi===0;if(alone){const ds=g.flatMap(i=>v[i].p.map(n=>parse(n).d));u=ds.reduce((a,b)=>a+b,0)/ds.length<=mid}GUP.set(g,u);GN.set(g,[])});
          let t=0;
          v.forEach((e,ei)=>{
            const x=xAt(t),grp=gOf[ei]&&GN.has(gOf[ei])?gOf[ei]:null;
            if(!e.p.length&&h==='lh'&&vi===0){   // left hand's upper voice: no rest when the chord above it is sounding (one chord across both staves, as in the original)
              let tt=0;const rhv=bar.rh[1].find(x=>{const hit=tt<=t+1e-6&&t<tt+x.d-1e-6;tt+=x.d;return hit});
              if(rhv&&rhv.p.length||rhv&&bar.rh[1].some(x=>x.p.length)){t+=e.d;return}}
            if(!e.p.length){   // rest
              if(e.d>=barLen-1e-6){const y=alone?stT+sp:(vi===0?stT-.0*sp:stT+3*sp);s+=gl('restWhole',bx+bw/2-gw('restWhole')/2,y)}
              else if(e.d===2)s+=gl('restHalf',x,vi===0?stT+2*sp:stT+3*sp);
              else{let ry=alone?stT+2*sp:vi===0?stT+.6*sp:stT+3.4*sp;   // keep clear of the other voice's notes at the same beat
                let tt=0;const oe=other.find(x=>{const hit=Math.abs(tt-t)<1e-6;tt+=x.d;return hit});
                if(!alone&&oe&&!oe.p.length&&Math.abs(oe.d-e.d)<1e-6){if(vi===0){t+=e.d;return}ry=stT+2*sp}   // both voices rest together: one shared rest in the middle (Mali 10.12)
                else if(!alone&&oe&&oe.p.length){const ds=oe.p.map(n=>parse(n).d);ry=vi===0?Math.min(ry,yy(Math.max(...ds))-2.4*sp):Math.max(ry,yy(Math.min(...ds))+2.4*sp)}
                s+=e.d<1-1e-6?gl('rest8',x+.15*sp,ry-.2*sp):gl('restQuarter',x+.1*sp,ry)}
              tieIn[h+vi]=[];t+=e.d;return}
            const ns=e.p.map(parse).sort((a,b)=>a.d-b.d);
            let up=vi===0;if(alone){const av=ns.reduce((a,n)=>a+n.d,0)/ns.length;up=av<=mid}if(grp)up=GUP.get(grp);
            // accidentals: a sign when the note differs from the key or from earlier in the bar
            const acc=ns.map(n=>{const k=n.l+'_'+n.o,cur=k in state[h]?state[h][k]:ksAlt(n.l);state[h][k]=n.a;return n.a===cur?null:n.a});
            // heads: a second in a chord sits on the other side of the stem
            const side=ns.map(()=>0);
            if(up){for(let i=1;i<ns.length;i++)if(ns[i].d-ns[i-1].d===1&&side[i-1]===0)side[i]=1}
            else{for(let i=ns.length-2;i>=0;i--)if(ns[i+1].d-ns[i].d===1&&side[i+1]===0)side[i]=-1}
            const head=e.d>=4?'nhWhole':e.d>=2?'nhHalf':'nhBlack';
            let ac=0;   // accidentals stacked in columns when close
            const accCols=[];
            ns.map((n,i)=>[n,i]).reverse().forEach(([n,i])=>{if(acc[i]==null)return;const g=acc[i]<0?'flat':acc[i]>0?'sharp':'natural';
              let col=0;while(accCols.some(c=>c.col===col&&Math.abs(c.d-n.d)<6))col++;accCols.push({col,d:n.d});
              const ax=x-.35*sp-gw(g)-col*1.05*sp+(side[i]<0?-HW:0);s+=gl(g,ax,yy(n.d))});
            ns.forEach((n,i)=>{const y=yy(n.d),hx=x+side[i]*HW;
              // ledger lines
              const lo=h==='rh'?2:-10,hi=lo+8;
              if(n.d<lo)for(let dd=lo-2;dd>=n.d;dd-=2)s+=ln(hx-.45*sp,yy(dd),hx+HW+.45*sp,yy(dd),1);
              if(n.d>hi)for(let dd=hi+2;dd<=n.d;dd+=2)s+=ln(hx-.45*sp,yy(dd),hx+HW+.45*sp,yy(dd),1);
              const vk=h+vi,tied=(tieIn[vk]||[]).includes(n.d*10+n.a),mel=h==='rh'&&vi===0&&i===ns.length-1&&!tied;
              s+=gl(head,hx,y,1,1,mel&&o.names?NOTE_COL[((n.d%7)+7)%7]:INK,mel?'nh':'');   // melody heads keep class nh: the listening marker finds them
              if(mel&&o.names)s+=`<text class="nn" x="${f(hx+HW/2)}" y="${f(T-5.1*sp)}" font-size="${f(1.5*sp)}" font-weight="700" text-anchor="middle" fill="${NOTE_COL[((n.d%7)+7)%7]}">${NM[((n.d%7)+7)%7]}${n.a>0?'♯':n.a<0?'♭':''}</text>`;
              // dot
              if(Math.abs(e.d-3)<1e-6||Math.abs(e.d-1.5)<1e-6||Math.abs(e.d-.75)<1e-6){const dy=(n.d%2===0)?-sp/2:0;s+=gl('dot',x+HW+(side.some(v=>v>0)?HW:0)+.35*sp,y+dy)}
              heads.push({h,vi,bar:bar.no,t,e,pitch:n.d*10+n.a,x:hx,y,up,last:false})});
            tieIn[h+vi]=e.t?ns.map(n=>n.d*10+n.a):[];
            const base=e.d>=1-1e-6?1:e.d>=.5-1e-6?.5:.25;
            if(grp)GN.get(grp).push({x,yl:yy(ns[0].d),yh:yy(ns[ns.length-1].d),base});
            else if(head!=='nhWhole'){const yl=yy(ns[0].d),yh=yy(ns[ns.length-1].d);let sx,ey;
              if(up){sx=x+HW-.6;ey=Math.min(yh-3.5*sp,h==='rh'?yy(6):yy(-6));s+=ln(sx,yl-.0,sx,ey,SW)}
              else{sx=x+.6;ey=Math.max(yl+3.5*sp,h==='rh'?yy(6):yy(-6));s+=ln(sx,yh,sx,ey,SW)}
              if(base<1)s+=gl((base===.5?'flag8':'flag16')+(up?'Up':'Down'),sx-.6,ey)}
            t+=e.d});
          // the joined groups: flat beam (like the game's sheets), every stem reaches it
          GN.forEach((g,key)=>{if(!g.length)return;const up=GUP.get(key),th=.5*sp,gap=.75*sp;
            const by=up?Math.min(...g.map(q=>q.yh-3.5*sp),h==='rh'?yy(6):yy(-6)):Math.max(...g.map(q=>q.yl+3.5*sp),h==='rh'?yy(6):yy(-6));
            const sx=g.map(q=>up?q.x+HW-.6:q.x+.6);g.forEach((q,i)=>s+=ln(sx[i],up?q.yl:q.yh,sx[i],by,SW));
            const bm=(a,b,off)=>s+=`<rect x="${f(Math.min(a,b)-SW/2)}" y="${f(up?by+off:by-off-th)}" width="${f(Math.abs(b-a)+SW)}" height="${f(th)}" fill="${INK}"/>`;
            bm(sx[0],sx[sx.length-1],0);
            for(let i=0;i<g.length-1;i++)if(g[i].base<.5&&g[i+1].base<.5)bm(sx[i],sx[i+1],gap);
            g.forEach((q,i)=>{if(q.base<.5&&!(g[i-1]&&g[i-1].base<.5)&&!(g[i+1]&&g[i+1].base<.5)){const st=.9*sp;bm(sx[i],i?sx[i]-st:sx[i]+st,gap)}})})})});
      });
    // ties: from a tied head to the same pitch in the same voice next time it sounds
    const tieArc=(x1,x2,y,up)=>{const dy=up?-1:1,yy=y+dy*.6*sp,c=dy*1.4*sp;return `<path d="M${f(x1)} ${f(yy)}C${f(x1+(x2-x1)*.25)} ${f(yy+c)} ${f(x2-(x2-x1)*.25)} ${f(yy+c)} ${f(x2)} ${f(yy)}C${f(x2-(x2-x1)*.25)} ${f(yy+c*.75)} ${f(x1+(x2-x1)*.25)} ${f(yy+c*.75)} ${f(x1)} ${f(yy)}Z" fill="${INK}"/>`};
    // slurs over the melody: one arc above the stems; a slur that runs on to the next line is drawn in two parts
    const b0=L[0].no,b1=L[L.length-1].no,mel=heads.filter(q=>q.h==='rh'&&q.vi===0);
    // hairpins (< >) just above the stems, under the slur, as in the original
    const HY=[],HROW=Math.min(T-1.2*sp,...mel.map(q=>q.y-3.5*sp))-1.1*sp;   // one row for the line's hairpins, above its highest stem
    HAIRS.forEach(m=>{const fa=m.from[0]-1,ta=m.to[0]-1;if(ta<b0||fa>b1)return;
      const xa=fa>=b0?BX[fa](m.from[1])+HW*.3:xs-.2*sp,xz=ta<=b1?BX[ta](m.to[1])-.3*sp:xe-.5*sp;if(xz-xa<1.5*sp)return;
      const y=HROW,o2=.55*sp;
      const cr=m.t==='cresc',open=(cr?fa>=b0:ta<=b1)?0:o2*.5;   // the narrow end stays a little open when the hairpin goes on to the next line
      const xp=cr?xa:xz,xw=cr?xz:xa;s+=`<path class="mk" d="M${f(xw)} ${f(y-o2)}L${f(xp)} ${f(y-open)}M${f(xp)} ${f(y+open)}L${f(xw)} ${f(y+o2)}" fill="none" stroke="${INK}" stroke-width="1"/>`;HY.push([xa,xz,y-o2])});
    SLURS.forEach(m=>{const fa=m.from[0]-1,ta=m.to[0]-1;if(ta<b0||fa>b1)return;
      const top_=(bn,bt)=>mel.filter(q=>q.bar===bn&&Math.abs(q.t-bt)<1e-3).sort((a,b)=>a.y-b.y)[0];
      const A=fa>=b0?top_(fa,m.from[1]):null,Z=ta<=b1?top_(ta,m.to[1]):null;
      const x1=A?A.x+HW*.7:xs-.4*sp,x2=Z?Z.x+HW*.3:xe-.4*sp;
      const inside=mel.filter(q=>q.x>=x1-HW&&q.x<=x2+HW);const tip=Math.min(T-.6*sp,...inside.map(q=>q.y-3.5*sp));
      const hy0=Math.min(Infinity,...HY.filter(([a,z])=>z>x1-2*sp&&a<x2+2*sp).map(([a,z,yy])=>yy)),cap=v=>Math.min(v,hy0-.55*sp);   // with hairpins under it, the whole slur rides above them
      const y1=cap(A?Math.min(A.y-3.9*sp,tip+1.4*sp):tip+.4*sp),y2=cap(Z?Math.min(Z.y-3.9*sp,tip+1.4*sp):tip+.4*sp),hy=Math.min(Infinity,...HY.filter(([a,z])=>z>x1&&a<x2).map(([a,z,yy])=>yy)),c=Math.min(Math.min(y1,y2,tip)-Math.min(1.6*sp,(x2-x1)*.12)-.2*sp,hy-1.25*sp),th=.16*sp;
      s+=`<path class="mk" d="M${f(x1)} ${f(y1)}C${f(x1+(x2-x1)*.2)} ${f(c)} ${f(x2-(x2-x1)*.2)} ${f(c)} ${f(x2)} ${f(y2)}C${f(x2-(x2-x1)*.2)} ${f(c+th*2.2)} ${f(x1+(x2-x1)*.2)} ${f(c+th*2.2)} ${f(x1)} ${f(y1)}Z" fill="${INK}"/>`});
    pending.forEach(p=>{const nx=heads.find(q=>q.h===p.h&&q.vi===p.vi&&q.pitch===p.pitch);const x2=nx?nx.x-.15*sp:xs+.5*sp;s+=tieArc(xs-1.2*sp,x2,p.y2,p.up)});
    pending=[];
    heads.forEach((hd,i)=>{if(!hd.e.t)return;const nx=heads.find((q,j)=>j>i&&q.h===hd.h&&q.vi===hd.vi&&q.pitch===hd.pitch&&q.e!==hd.e);
      if(nx)s+=tieArc(hd.x+HW+.15*sp,nx.x-.15*sp,hd.y,hd.up);
      else{s+=tieArc(hd.x+HW+.15*sp,xe-.3*sp,hd.y,hd.up);pending.push({h:hd.h,vi:hd.vi,pitch:hd.pitch,y2:hd.y,up:hd.up})}});
    out.push(`<div class="sys"><svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${f(H)}" width="100%" style="display:block;direction:ltr;font-family:Rubik,system-ui,sans-serif;color:${INK}">${s}</svg></div>`);
  });
  return out.join('');
}
if(typeof module!=='undefined')module.exports={pianoSVG};
// node dev/piano_sheet.js dev/pieces/<id>.json PER W [ks m tempo] → the sheet's HTML on stdout (dev/song_pages.py calls it)
if(typeof require!=='undefined'&&require.main===module){const fs=require('fs'),path=require('path'),R=path.join(__dirname,'..');
  const G=fs.readFileSync(path.join(R,'beta/game.js'),'utf8'),i=G.indexOf('const MG='),j=G.indexOf('};',i);const MG=eval('('+G.slice(i+9,j+1)+')');
  Object.assign(MG,JSON.parse(fs.readFileSync(path.join(__dirname,'pieces/mg2.json'),'utf8')));
  const [file,per,W,ks,m,tempo]=process.argv.slice(2);process.stdout.write(pianoSVG(JSON.parse(fs.readFileSync(file,'utf8')),{per:+per,W:+W,ks:+(ks||0),m:m||'4/4',tempo:tempo||'',MG,sp:+W>400?6.2:5,style:process.env.STYLE||''}))}
