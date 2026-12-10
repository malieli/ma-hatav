# render a song page's tune offline (old piano vs new piano sets) to WAV, exactly with the page's scheduling rules
import asyncio,sys,base64,numpy as np,wave
from playwright.async_api import async_playwright
SONG,SECS,OUT=sys.argv[1],float(sys.argv[2]),sys.argv[3]
JS="""async ([which,secs])=>{const sr=44100,AC=new OfflineAudioContext(2,Math.round(sr*secs),sr);const beat=60/PAGE.bpm;let t=.3,at=0;
 const dec=u=>new Promise(ok=>{const b=atob(u.split(',')[1]),a=new Uint8Array(b.length);for(let j=0;j<b.length;j++)a[j]=b.charCodeAt(j);AC.decodeAudioData(a.buffer,ok,()=>ok(null))});
 if(which==='old'){const l=await (await fetch(PAGE.root+'sounds/piano.json')).json(),B=await Promise.all(l.map(dec));
   NOTES.forEach(([m,len,fe])=>{if(fe)len+=Math.min(len*.5,2);const b=B[m-60];if(b){const s=AC.createBufferSource(),g=AC.createGain();s.buffer=b;s.connect(g);g.connect(AC.destination);g.gain.setValueAtTime(.85,t+at);g.gain.setTargetAtTime(0,t+at+Math.max(.3,len*beat*.9),.15);s.start(t+at);s.stop(t+at+len*beat+1)}at+=len*beat})}
 else{const P=makePiano();await P.init(AC,await (await fetch(PAGE.root+'sounds/piano-'+which+'.json')).json());let q=0;const bar=PAGE.bar||4,down=x=>PAGE.bs?PAGE.bs.concat(PAGE.pk).some(y=>Math.abs(y-x)<1e-6):Math.abs(((x-PAGE.pk)%bar+bar)%bar)<1e-6;
   NOTES.forEach(([m,len,fe],i)=>{const q0=q;q+=len;if(fe)len+=Math.min(len*.5,2);const vel=Math.min(1,.62+(down(q0)?.1:Math.abs(q0-Math.round(q0))<1e-6?.03:0)+(len>=2?.05:0)+(i===NOTES.length-1?.04:0));P.note(AC,AC.destination,m,t+at,len*beat,vel);at+=len*beat})}
 const r=await AC.startRendering();const enc=a=>{const u=new Uint8Array(a.buffer);let s='';for(let i=0;i<u.length;i+=32768)s+=String.fromCharCode.apply(null,u.subarray(i,i+32768));return btoa(s)};
 return [enc(r.getChannelData(0)),enc(r.getChannelData(1))]}"""
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch();pg=await b.new_page()
    await pg.goto(f'http://localhost:8766/beta/shirim/{SONG}/');await pg.wait_for_timeout(800)
    for which in sys.argv[4].split(','):
      L,R=await pg.evaluate(JS,[which,SECS])
      a=np.stack([np.frombuffer(base64.b64decode(L),np.float32),np.frombuffer(base64.b64decode(R),np.float32)],1)
      w=wave.open(f'{OUT}/{SONG}-{which}.wav','wb');w.setnchannels(2);w.setsampwidth(2);w.setframerate(44100);w.writeframes((np.clip(a,-1,1)*32767).astype(np.int16).tobytes());w.close()
      print(which,'peak',round(float(np.abs(a).max()),3),'rms dB',round(20*np.log10(np.sqrt((a**2).mean())+1e-9),1))
    await b.close()
asyncio.run(main())
