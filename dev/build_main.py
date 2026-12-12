# Run from the repo root: python3 dev/build_main.py   (shows what will go to the main version and stops)
#                         python3 dev/build_main.py --approved   (builds it, after Mali approved that list)
# Builds the main game from the beta: beta/{index.html,style.css,songs.js,game.js} -> the same four files in the repo root.
# Same game, without the test buttons, speed and character options, the new instruments, and songs not yet approved.
import subprocess,sys,json,re,os
FILES=['index.html','style.css','songs.js','game.js']
def git(*a): return subprocess.run(['git',*a],capture_output=True,text=True,check=True).stdout.strip()

# 1) what is about to go to the main version: every beta change since the last main build
if git('status','--porcelain','beta'):
    sys.exit('Stopped: the beta has changes that were not committed yet. Commit them (or undo them) first.')
last=git('log','-1','--format=%H','--',*FILES)          # last commit that touched the main files (root paths only)
changes=git('log','--reverse','--format=%h %ad  %s','--date=format:%d.%m %H:%M',f'{last}..HEAD','--','beta')
print('Beta changes since the last main build:\n'+(changes or '  (none)')+'\n')
if '--approved' not in sys.argv:
    sys.exit('Nothing built. Show Mali this list; when she approves all of it, run again with --approved.\n'
             'A change she did not approve must be behind a switch in dev/features.json (set to false) first.')

F={f:open('beta/'+f).read() for f in FILES}

# 2) feature switches: every switch used in the beta must be listed in dev/features.json, and vice versa
FEATS=json.load(open('dev/features.json'))['features']
used=set(re.findall(r"\bon\('([\w-]+)'\)",F['game.js']))|set(re.findall(r'data-feature="([\w-]+)"',F['index.html']+F['game.js']))
import glob as _g
used|=set(re.findall(r'data-feature="([\w-]+)"',''.join(open(x).read() for x in _g.glob('beta/shirim/*/index.html')+[f'beta/shirim/{f}.html' for f in ('index','beginners','intermediate','advanced','access','contact','terms','privacy','blank','halilit') if os.path.exists(f'beta/shirim/{f}.html')])))   # switches used only on the song pages / the songs list
assert not used-set(FEATS),('switches used in the beta but missing from dev/features.json:',used-set(FEATS))
assert not set(FEATS)-used,('switches in dev/features.json that the beta no longer uses (remove them):',set(FEATS)-used)
off=[f for f,v in FEATS.items() if v is False]
print('Switched off in the main version:',', '.join(off) or 'nothing')
def rep(a,b,c=1):
    # a replacement may sit in any of the files; the count is over all of them together
    n=sum(t.count(a) for t in F.values()); assert n==c,(a[:70],n)
    for f in F: F[f]=F[f].replace(a,b)
rep('<meta name="robots" content="noindex">\n','')
rep('src="../logo-clef.png"','src="logo-clef.png"');rep('href="../favicon-clef-48.png"','href="favicon-clef-48.png"');rep('href="../favicon-clef-32.png"','href="favicon-clef-32.png"');rep('href="../apple-touch-icon-clef.png"','href="apple-touch-icon-clef.png"')
rep("'ma-hatav-beta-inst'","'ma-hatav-inst'",2);rep("'ma-hatav-beta-opt2'","'ma-hatav-opt'",2);rep("'ma-hatav-beta-prof'","'ma-hatav-prof'",3);rep("'ma-hatav-beta'","'ma-hatav'",2)
rep('<span class="betaTag">בטא</span> ','')
rep('<b style="margin-top:14px">מהירות</b>','<b style="margin-top:14px" class="betaOnly">מהירות</b>')
rep('<div class="insts speeds"','<div class="insts speeds betaOnly"')
rep('<label class="tog"><input type="checkbox" id="optChar">','<label class="tog betaOnly"><input type="checkbox" id="optChar">')
rep('<b style="margin-top:14px">בדיקה (רק בבטא)</b>','<b style="margin-top:14px" class="betaOnly">בדיקה (רק בבטא)</b>')
rep('<div class="dbg">','<div class="dbg betaOnly">',2)
rep('.ask svg{','.ask svg{width:22px;height:22px;flex:none}\n.betaOnly{display:none!important}\n.ask svg{')
rep("let OPT={char:false,color:true,speed:'mid',mute:false,tr:0};","let OPT={char:false,color:true,speed:'mid',mute:false,tr:0};const FORCE={char:false,speed:'mid'};")
rep("function saveOpt(){","Object.assign(OPT,FORCE);function saveOpt(){")
rep("fetch('../sounds/","fetch('sounds/",2);rep("IMGDIR='../img/'","IMGDIR='img/'")
# the new instruments stay in the beta until approved
rep("const INSTS=[['piano','פסנתר'],['recorder','חלילית'],['xylophone','קסילופון'],['marimba','מרימבה'],['vibraphone','ויברפון'],['celesta','צ׳לסטה'],['harp','נבל'],",
    "const INSTS=[['piano','פסנתר'],['xylophone','קסילופון'],")

rep("AVDIR='../avatars/'","AVDIR='avatars/'");rep("RESDIR='../results/'","RESDIR='results/'")
# songs in the main game: only the ones Mali approved (the rest stay in the beta)
MAIN_SONGS=['הקנון','מוזיקה לילית קטנה','גימנופדי מס׳ 1','לרגו – מהעולם החדש','בוקר','מינואט בסול','לאליזה','הבה נגילה','מה נשתנה','דיינו','אחד מי יודע','חג פורים','מעוז צור','שיר השמחה','סביבון','חנוכה חנוכה','הנרות הללו','משנכנס אדר','אדון הסליחות','אין אדיר','ימי החנוכה','לכבוד החנוכה','הנה מה טוב','הבה נרימה','מי ימלל','יום הולדת שמח','אחי יעקב']
rep("SONGS.forEach(s=>s.notes=s.n.split(',')","SONGS.splice(0,SONGS.length,...SONGS.filter(s=>"+repr(MAIN_SONGS)+".includes(s.t)));\nSONGS.forEach(s=>s.notes=s.n.split(',')")
rep("const FEAT={};","const FEAT="+json.dumps({f:False for f in off})+";")
if off: rep('.betaOnly{display:none!important}','.betaOnly{display:none!important}\n'+','.join(f'[data-feature="{f}"]' for f in off)+'{display:none!important}')
# visit statistics (GoatCounter, Mali's account 'mali', 8.12) — main version only, the beta is not counted
assert F['index.html'].count('</head>')==1;F['index.html']=F['index.html'].replace('</head>','<script data-goatcounter="https://mali.goatcounter.com/count" async src="https://gc.zgo.at/count.js"></script>\n</head>')
for f in FILES: open(f,'w').write(F[f])
subprocess.run([sys.executable,'dev/stamp.py','.'],check=True)
print('main built:',', '.join(f'{f} {len(F[f])}' for f in FILES))

# song pages: built again with only the songs approved for production (song_pages.py --main -> beta/shirim-main), then copied to shirim/
import os,shutil,glob,subprocess
subprocess.run([sys.executable,'dev/song_pages.py','--main'],check=True,stdout=subprocess.DEVNULL)
pages=json.load(open('dev/song_pages.json'))
titles={m.group(1):m.group(2) for m in re.finditer(r"\{id:'([\w-]+)',t:'([^']+)'",F['songs.js'])}
shutil.rmtree('shirim',ignore_errors=True);os.makedirs('shirim')
for sid in sorted(os.path.basename(os.path.dirname(x)) for x in glob.glob('beta/shirim-main/*/index.html')):
    assert titles.get(sid) in MAIN_SONGS,('song page for a song not in the main game:',sid)
    t=open(f'beta/shirim-main/{sid}/index.html').read();assert t.count('../../../')>=3
    if off: t=t.replace('</head>','<style>'+','.join(f'[data-feature="{f}"]' for f in off)+'{display:none!important}</style></head>',1)
    os.makedirs(f'shirim/{sid}');open(f'shirim/{sid}/index.html','w').write(t.replace('../../../','../../'))
shutil.copy('beta/shirim-main/list.js','shirim/list.js')   # the shared song list + side list (song pages load ../list.js)
for f in ('song.js','song.css'):shutil.copy(f'beta/shirim-main/{f}',f'shirim/{f}')   # style + code shared by every song page
shutil.copytree('beta/shirim-main/sheets','shirim/sheets')   # other keys + guitar tab, loaded by a song page when asked for
os.makedirs('shirim/img',exist_ok=True)   # song pictures (dev/song_images.py): only for the approved songs' pages
for f in (glob.glob('beta/shirim/img/*.*') if json.load(open('dev/features.json')).get('site',{}).get('songimg') else []):   # not until Mali approves (features.json site.songimg)
    sid=os.path.basename(f).rsplit('.',1)[0].removesuffix('-share')
    if os.path.isdir(f'shirim/{sid}'):shutil.copy(f,'shirim/img/')
t=open('beta/shirim-main/index.html').read();assert t.count('../../')>=2
if off: t=t.replace('</head>','<style>'+','.join(f'[data-feature="{f}"]' for f in off)+'{display:none!important}</style></head>',1)
open('shirim/index.html','w').write(t.replace('../../','../'))
for lp in ('beginners','intermediate','advanced','contact','access','terms','privacy','blank','kriat-tavim'):   # + kriat-tavim = the קריאת תווים guide (Mali 11.12); blank = דפי תווים ריקים (11.12)   # the level pages (same folder, same paths as the list)
    if not os.path.exists(f'beta/shirim-main/{lp}.html'):   # a level with no songs has no page (מתקדם, 8.12)
        if os.path.exists(f'shirim/{lp}.html'):os.remove(f'shirim/{lp}.html')
        continue
    t=open(f'beta/shirim-main/{lp}.html').read()
    if off: t=t.replace('</head>','<style>'+','.join(f'[data-feature="{f}"]' for f in off)+'{display:none!important}</style></head>',1)
    open(f'shirim/{lp}.html','w').write(t.replace('../../','../'))
if os.path.exists('shirim/blank.html'):shutil.copytree('beta/shirim/blank','shirim/blank')   # the 14 old blank-sheet PDFs + previews (site_pages puts the PDFs back at their old addresses)
for f in sorted(glob.glob('beta/shirim-main/hag-*.html')):   # holiday pages (9.12): only holidays with 2+ approved songs get one
    t=open(f).read()
    if off: t=t.replace('</head>','<style>'+','.join(f'[data-feature="{x}"]' for x in off)+'{display:none!important}</style></head>',1)
    open('shirim/'+os.path.basename(f),'w').write(t.replace('../../','../'))
if 'pdf' not in off:   # the PDF of every approved song (dev/song_pdfs.py prints them from the beta pages; run it before this build)
    os.makedirs('shirim/pdf',exist_ok=True)
    for sid in sorted(os.path.basename(os.path.dirname(x)) for x in glob.glob('shirim/*/index.html')):
        assert os.path.exists(f'beta/shirim/pdf/{sid}.pdf'),('no PDF for',sid,'- run python3 dev/song_pdfs.py first')
        shutil.copy(f'beta/shirim/pdf/{sid}.pdf','shirim/pdf/')
print('song pages:',len(glob.glob('shirim/*/index.html')))
print('NEXT: python3 dev/site_pages.py ../malieli.github.io  (publishes them at rediez.co.il/<id>), then python3 dev/check_site.py main && python3 dev/check_site.py site (the tester; fix anything it lists), then commit + push both repos')
