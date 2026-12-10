# chromatic scale 48..88 through the engine (each note 1.5 s held, 2 s apart) + long notes test; per-note level, jumps, cents, clicks
import asyncio,sys,base64,numpy as np
from playwright.async_api import async_playwright
JS="""async ([set,notes,dur,gap])=>{const sr=44100,AC=new OfflineAudioContext(2,Math.round(sr*(notes.length*gap+2)),sr);const P=makePiano();
 await P.init(AC,await (await fetch(PAGE.root+'sounds/piano-'+set+'.json')).json());notes.forEach((m,i)=>P.note(AC,AC.destination,m,.2+i*gap,dur,.75));
 const r=await AC.startRendering(),a=r.getChannelData(0),u=new Uint8Array(a.buffer);let s='';for(let i=0;i<u.length;i+=32768)s+=String.fromCharCode.apply(null,u.subarray(i,i+32768));return btoa(s)}"""
def f0(x,sr=44100):
    x=x*np.hanning(len(x));X=np.abs(np.fft.rfft(x,len(x)*8));fr=np.fft.rfftfreq(len(x)*8,1/sr)
    # harmonic product spectrum for a robust fundamental
    h=X.copy()
    for k in (2,3):h[:len(X)//k]*=X[::k][:len(X)//k]
    lo=np.searchsorted(fr,50);return fr[lo+np.argmax(h[lo:len(X)//3])]
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch();pg=await b.new_page();await pg.goto('http://localhost:8766/beta/shirim/maoz-tzur/');await pg.wait_for_timeout(600)
    for set in ('ms',):
      notes=list(range(48,89));a=np.frombuffer(base64.b64decode(await pg.evaluate(JS,[set,notes,1.5,2])),np.float32);sr=44100
      lv=[];lv1=[];cents=[]
      for i,m in enumerate(notes):
        s=int((.2+i*2)*sr);seg=a[s:s+int(.3*sr)];lv.append(20*np.log10(np.sqrt((seg**2).mean())+1e-9));seg=a[s+int(.9*sr):s+int(1.2*sr)];lv1.append(20*np.log10(np.sqrt((seg**2).mean())+1e-9))
        ex=440*2**((m-69)/12);g=f0(a[s+int(.15*sr):s+int(.65*sr)]);c=1200*np.log2(g/ex);c=(c+600)%1200-600 if abs(c)>300 else c;cents.append(c)
      lv=np.array(lv);j=np.abs(np.diff(lv))
      d=np.abs(np.diff(a));hp=a-np.convolve(a,np.ones(9)/9,'same');spk=np.sort(np.abs(hp))[-5:]
      print(set,'levels dB min/max',round(lv.min(),1),round(lv.max(),1),'max neighbour jump',round(j.max(),1),'at',notes[int(j.argmax())],'->',notes[int(j.argmax())+1])
      l1=np.array(lv1);j1=np.abs(np.diff(l1));print('  at ~1s: max neighbour jump',round(j1.max(),1),'at',notes[int(j1.argmax())],'| jumps >6dB:',[(notes[i],notes[i+1],round(j1[i],1)) for i in np.where(j1>6)[0]])
      print('  cents worst',[(notes[i],round(cents[i])) for i in np.argsort(-np.abs(cents))[:5]])
      print('  biggest hp spikes',np.round(spk,4),'signal peak',round(float(np.abs(a).max()),3))
      # long notes 6 s: level at 1,3,5 s relative to start
      L=[60,64,67,72,74,76,78,81,84];a=np.frombuffer(base64.b64decode(await pg.evaluate(JS,[set,L,6,7])),np.float32)
      out=[]
      for i,m in enumerate(L):
        s=int((.2+i*7)*sr);r=lambda t:20*np.log10(np.sqrt((a[s+int(t*sr):s+int((t+.2)*sr)]**2).mean())+1e-9)
        out.append((m,round(r(3)-r(0)),round(r(5.5)-r(0))))
      print('  long notes (midi, dB at 3s, dB at 5.5s vs start)',out)
    await b.close()
asyncio.run(main())
