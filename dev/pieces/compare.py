"""Side-by-side check of the two looks for piano pieces (Mali 10.12): A = as now, B = the song pages' look. Writes beta/shirim/<id>/compare.html"""
import subprocess,os,sys
sid=sys.argv[1] if len(sys.argv)>1 else 'gymnopedie-1'
R=os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
def draw(per,W,style):
    return subprocess.run(['node',f'{R}/dev/piano_sheet.js',f'{R}/dev/pieces/{sid}.json',str(per),str(W),'2','3/4','Lent et douloureux'],capture_output=True,text=True,check=True,env={**os.environ,'STYLE':style}).stdout
A=(draw(4,520,''),draw(2,330,''));B=(draw(4,520,'site'),draw(2,330,'site'));C=(draw(4,520,'mid'),draw(2,330,'mid'))
html=f'''<!doctype html><html lang="he" dir="rtl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex">
<title>השוואה – שני סגנונות לפסנתר</title><link href="https://fonts.googleapis.com/css2?family=Rubik:wght@400;500;700&display=swap" rel="stylesheet">
<style>*{{box-sizing:border-box}}body{{margin:0;font-family:Rubik,system-ui,sans-serif;color:#1f2340;background:#f4f7fb}}main{{max-width:860px;margin:0 auto;padding:18px}}
h1{{font-size:24px;margin:4px 0 12px}}.tabs{{display:inline-flex;background:#1f23400f;border-radius:999px;padding:3px;margin-bottom:12px}}.tabs button{{border:0;background:none;border-radius:999px;padding:7px 16px;font:500 15px Rubik,sans-serif;color:#1f2340b3;cursor:pointer}}.tabs button.on{{background:#fff;color:#1f2340;font-weight:600;box-shadow:0 1px 3px #1f234029}}
.sheet{{background:#fff;border-radius:16px;padding:14px 12px;box-shadow:0 2px 14px #1f234012}}.v[hidden]{{display:none}}.narrow{{display:none}}@media (max-width:600px){{.wide{{display:none}}.narrow{{display:block}}}}</style></head><body><main>
<h1>גימנופדי – השוואת סגנונות</h1>
<div class="tabs"><button class="on" data-v="a">א – כמו עכשיו</button><button data-v="c">ג – בין לבין</button><button data-v="b">ב – כמו דפי השירים</button></div>
<div class="sheet"><div class="v" id="a"><div class="wide">{A[0]}</div><div class="narrow">{A[1]}</div></div><div class="v" id="c" hidden><div class="wide">{C[0]}</div><div class="narrow">{C[1]}</div></div><div class="v" id="b" hidden><div class="wide">{B[0]}</div><div class="narrow">{B[1]}</div></div></div>
</main><script>document.querySelectorAll('.tabs button').forEach(b=>b.onclick=()=>{{document.querySelectorAll('.tabs button').forEach(x=>x.classList.toggle('on',x===b));document.querySelectorAll('.v').forEach(v=>v.hidden=v.id!==b.dataset.v)}})</script></body></html>'''
import re
ds={};
def rep(m):
    cl,d,rest=m.group(1) or '',m.group(2),m.group(3)
    k=ds.setdefault(d,f'g{len(ds)}');return f'<use href="#{k}"{cl}{rest}'
html=re.sub(r'<path( class="[^"]*")? d="([^"]+)"( fill="[^"]*" transform="[^"]*"/>)',rep,html)
html=html.replace('<main>','<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs>'+''.join(f'<path id="{k}" d="{d}"/>' for d,k in ds.items())+'</defs></svg><main>',1)
open(f'{R}/beta/shirim/{sid}/compare.html','w').write(html);print('wrote compare.html',len(html))
