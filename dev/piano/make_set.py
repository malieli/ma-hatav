# build a piano sample set: mono mp3, trimmed, loudness-matched, as sounds/<name>.json {"m":[midi...],"d":[data URIs]}
import sys,subprocess,json,base64,numpy as np,os
src,name,kind=sys.argv[1],sys.argv[2],sys.argv[3]   # kind: msb (wav per midi) | sal (Tone.js names)
SR=44100;MIDIS=[36+3*i for i in range(21)]
NAMES=['C','Cs','D','Ds','E','F','Fs','G','Gs','A','As','B']
def load(m):
    f=f'{src}/{m}.wav' if kind=='msb' else f'{src}/{NAMES[m%12]}{m//12-1}.mp3'
    raw=subprocess.run(['ffmpeg','-v','error','-i',f,'-ac','1','-ar',str(SR),'-f','f32le','-'],capture_output=True,check=True).stdout
    return np.frombuffer(raw,np.float32).copy()
out=[];info=[]
for m in MIDIS:
    a=load(m);pk=np.abs(a).max()
    on=int(np.argmax(np.abs(a)>pk*10**(-40/20)));on=max(0,on-int(.002*SR));a=a[on:]   # onset: 40 dB under the peak, 2 ms before
    env=np.sqrt(np.convolve(a**2,np.ones(1024)/1024,'same'))
    below=np.where(env<pk*10**(-68/20))[0];below=below[below>SR*4]
    end=min(int(below[0]) if len(below) else len(a),int(SR*(7 if m<=84 else 4.5)))   # a held note must not die early (review 10.12): keep it until ~68 dB down, at least 4 s, at most 7 / 4.5 s
    a=a[:end];fl=min(int(.35*SR),end//3);a[-fl:]*=np.linspace(1,0,fl)**2
    rms=np.sqrt((a[:int(.35*SR)]**2).mean());info.append((m,rms,end/SR));out.append(a)
# sustain: samples decay at different speeds (review 10.12: up to 12 dB apart between neighbours ~1 s in). Bend each sample's
# decay toward a smooth trend across the keyboard, from 0.3 s on, at most ±9 dB, so a held note fades evenly up and down the keyboard.
H=int(.05*SR);T=int(4.5*SR)//H
def curve(x):
    n=min(len(x)//H,T);e=np.array([20*np.log10(np.sqrt((x[k*H:(k+1)*H]**2).mean())+1e-9) for k in range(n)])
    e=np.convolve(np.pad(e,3,mode='edge'),np.ones(7)/7,'valid');return np.pad(e,(0,T-n),mode='edge')
C=[curve(x)-curve(x)[:7].max() for x in out]
A=np.stack(C);X=np.array(MIDIS,float);FIT=np.stack([np.polyval(np.polyfit(X,A[:,k],2),X) for k in range(T)],1)   # a smooth trend across the keyboard at every moment
for i in range(len(out)):
    tgt=FIT[i]
    corr=np.clip(tgt-C[i],-9,9);ramp=np.clip((np.arange(T)*H/SR-.3)/.4,0,1);corr*=ramp
    g=np.interp(np.arange(len(out[i])),np.arange(T)*H+H//2,10**(corr/20));out[i]=out[i]*g
# loudness: same level in the first 0.35 s for every sample (a little softer at the very top, like a real piano)
for i,(m,rms,_) in enumerate(info):
    target=.12*(1-.15*max(0,m-84)/12)
    out[i]=np.clip(out[i]*target/rms,-.99,.99)
os.makedirs(f'/home/claude/snd/build/{name}',exist_ok=True);D=[]
for m,a in zip(MIDIS,out):
    p=f'/home/claude/snd/build/{name}/{m}.mp3'
    subprocess.run(['ffmpeg','-v','error','-y','-f','f32le','-ar',str(SR),'-ac','1','-i','-','-c:a','libmp3lame','-b:a','64k',p],input=a.astype(np.float32).tobytes(),check=True)
    D.append('data:audio/mp3;base64,'+base64.b64encode(open(p,'rb').read()).decode())
json.dump({'m':MIDIS,'d':D},open(f'/home/claude/snd/build/{name}.json','w'),separators=(',',':'))
print(name,'KB',os.path.getsize(f'/home/claude/snd/build/{name}.json')//1024,'lengths',[round(x[2],1) for x in info])
