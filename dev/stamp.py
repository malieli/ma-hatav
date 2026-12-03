# Run from the repo root after changing a version's CSS or JS:
#   python3 dev/stamp.py beta     (the beta)      ·  python3 dev/stamp.py .   (main — build_main.py does this for you)
# GitHub Pages lets browsers keep a file for ~10 minutes. Each file link in index.html carries ?v=<fingerprint of the file>,
# so when a file changes its link changes too, and players always get matching HTML, CSS and JS.
import hashlib,re,sys,os
d=sys.argv[1] if len(sys.argv)>1 else 'beta'
p=os.path.join(d,'index.html');t=open(p).read()
for f in ['style.css','songs.js','game.js']:
    v=hashlib.md5(open(os.path.join(d,f),'rb').read()).hexdigest()[:8]
    t,n=re.subn(r'(["\'])'+re.escape(f)+r'(\?v=[0-9a-f]*)?\1',r'\g<1>'+f+'?v='+v+r'\g<1>',t)
    assert n==1,(f,n)
open(p,'w').write(t);print('stamped',p)
