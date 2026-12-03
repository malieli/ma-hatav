# Run from the repo root: python3 dev/build_main.py
# Builds the main game from the beta: beta/{index.html,style.css,songs.js,game.js} -> the same four files in the repo root.
# Same game, without the test buttons, speed and character options, the new instruments, and songs not yet approved.
import subprocess,sys
FILES=['index.html','style.css','songs.js','game.js']
F={f:open('beta/'+f).read() for f in FILES}
def rep(a,b,c=1):
    # a replacement may sit in any of the files; the count is over all of them together
    n=sum(t.count(a) for t in F.values()); assert n==c,(a[:70],n)
    for f in F: F[f]=F[f].replace(a,b)
rep('<meta name="robots" content="noindex">\n','')
rep('src="../logo-note.png"','src="logo-note.png"');rep('href="../favicon.svg"','href="favicon.svg"');rep('href="../favicon-32.png"','href="favicon-32.png"');rep('href="../apple-touch-icon.png"','href="apple-touch-icon.png"')
rep("'ma-hatav-beta-inst'","'ma-hatav-inst'",2);rep("'ma-hatav-beta-opt2'","'ma-hatav-opt'",2);rep("'ma-hatav-beta-prof'","'ma-hatav-prof'",3);rep("'ma-hatav-beta'","'ma-hatav'",2)
rep('<span class="betaTag">בטא</span> ','')
rep('<b style="margin-top:14px">מהירות</b>','<b style="margin-top:14px" class="betaOnly">מהירות</b>')
rep('<div class="insts speeds"','<div class="insts speeds betaOnly"')
rep('<label class="tog"><input type="checkbox" id="optChar">','<label class="tog betaOnly"><input type="checkbox" id="optChar">')
rep('<b style="margin-top:14px">בדיקה (רק בבטא)</b>','<b style="margin-top:14px" class="betaOnly">בדיקה (רק בבטא)</b>')
rep('<div class="dbg">','<div class="dbg betaOnly">',2)
rep('.ask svg{','.ask svg{width:22px;height:22px;flex:none}\n.betaOnly{display:none!important}\n.ask svg{')
rep("let OPT={char:false,color:true,speed:'mid',mute:false};","let OPT={char:false,color:true,speed:'mid',mute:false};const FORCE={char:false,speed:'mid'};")
rep("function saveOpt(){","Object.assign(OPT,FORCE);function saveOpt(){")
rep("fetch('../sounds/","fetch('sounds/",2);rep("IMGDIR='../img/'","IMGDIR='img/'")
# the new instruments stay in the beta until approved
rep("const INSTS=[['piano','פסנתר'],['xylophone','קסילופון'],['marimba','מרימבה'],['vibraphone','ויברפון'],['celesta','צ׳לסטה'],['harp','נבל'],",
    "const INSTS=[['piano','פסנתר'],['xylophone','קסילופון'],")

rep("AVDIR='../avatars/'","AVDIR='avatars/'");rep("RESDIR='../results/'","RESDIR='results/'")
# songs in the main game: only the ones Mali approved (the rest stay in the beta)
MAIN_SONGS=['מעוז צור','שיר השמחה']
rep("SONGS.forEach(s=>s.notes=s.n.split(',')","SONGS.splice(0,SONGS.length,...SONGS.filter(s=>"+repr(MAIN_SONGS)+".includes(s.t)));\nSONGS.forEach(s=>s.notes=s.n.split(',')")
for f in FILES: open(f,'w').write(F[f])
subprocess.run([sys.executable,'dev/stamp.py','.'],check=True)
print('main built:',', '.join(f'{f} {len(F[f])}' for f in FILES))
