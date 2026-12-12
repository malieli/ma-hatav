# recorder sample set: mono mp3 64k, onset-trimmed, even loudness → build/<name>.json {"m":[midi],"d":[data URIs]}
import sys,subprocess,json,base64,numpy as np,os,glob
src,name=sys.argv[1],sys.argv[2];SR=44100
MID=sorted(int(os.path.basename(f)[:-4]) for f in glob.glob(src+'/*.wav'));D=[]
for m in MID:
    a=np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',f'{src}/{m}.wav','-ac','1','-ar',str(SR),'-f','f32le','-'],capture_output=True,check=True).stdout,np.float32).copy()
    pk=np.abs(a).max();on=max(0,int(np.argmax(np.abs(a)>pk*10**(-40/20)))-int(.002*SR));a=a[on:on+int(3.2*SR)]
    fl=int(.25*SR);a[-fl:]*=np.linspace(1,0,fl)**2
    rms=np.sqrt((a[int(.1*SR):int(.6*SR)]**2).mean());a=np.clip(a*.12/rms,-.99,.99)
    p=f'/home/claude/snd/build/{name}-{m}.mp3'
    subprocess.run(['ffmpeg','-v','error','-y','-f','f32le','-ar',str(SR),'-ac','1','-i','-','-c:a','libmp3lame','-b:a','64k',p],input=a.astype(np.float32).tobytes(),check=True)
    D.append('data:audio/mp3;base64,'+base64.b64encode(open(p,'rb').read()).decode())
json.dump({'m':MID,'d':D},open(f'/home/claude/snd/build/{name}.json','w'),separators=(',',':'))
print(name,os.path.getsize(f'/home/claude/snd/build/{name}.json')//1024,'KB')
