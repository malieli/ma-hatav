import re,json,sys
src=open('g1.ly').read()
def block(name):
    i=src.index(name+' =');j=src.index('{',i);
    # find matching brace of the outer block
    d=0
    for k in range(j,len(src)):
        if src[k]=='{':d+=1
        elif src[k]=='}':
            d-=1
            if d==0:return src[j+1:k]
STEPS='cdefgab';SEMI=[0,2,4,5,7,9,11]
class Rel:
    def __init__(s,step,octv):s.step=step;s.oct=octv  # last note (diatonic)
    def note(s,letter,marks):
        st=STEPS.index(letter)
        # choose octave so that interval <= fourth
        cand=[(o,abs((o*7+st)-(s.oct*7+s.step))) for o in (s.oct-1,s.oct,s.oct+1)]
        o=min(cand,key=lambda x:x[1])[0]
        o+=marks.count("'")-marks.count(',')
        s.step,s.oct=st,o;return st,o
def parse(text,rel):
    text=re.sub(r'%[^\n]*','',text)
    text=re.sub(r'\\markup\{[^}]*\}','',text)
    text=re.sub(r'\\override\s+[\w.-]+\s*=\s*#*[-\w#]+','',text)
    text=re.sub(r'\\change\s+Staff\s*=\s*\w+','',text)
    text=re.sub(r'\\context\s+\w+\s*=\s*"[^"]*"','',text)
    text=re.sub(r'\\[<>!]',' ',text)
    text=text.replace('\\rest','QREST')
    text=re.sub(r'\\[a-zA-Z]+','',text)
    text=re.sub(r'volta \d|#\d+|"[^"]*"|[!<>()^\\|]',lambda m:' ' if m.group(0) not in '<>' else m.group(0),text)
    text=text.replace('QREST','\\rest')
    toks=re.findall(r'<[^>]*>[\d.]*~?|[a-gsrR](?:is|es)*[\',]*\d*\.*(?:\\rest)?~?|[{}~]',text)
    ev=[];dur=1.0
    for t in toks:
        if t in '{}':continue
        if t=='~':
            ev[-1]['tie']=True;continue
        tie=t.endswith('~');t=t.rstrip('~')
        isrest=t.endswith('\\rest');t=t.replace('\\rest','')
        m=re.match(r'(<[^>]*>|[a-gsrR](?:is|es)*[\',]*)(\d*)(\.*)$',t)
        body,d,dots=m.groups()
        if d:
            dur=4/int(d)
            dur=dur*(1.5 if dots=='.' else 1.75 if dots=='..' else 1)
        if body[0]=='<':
            notes=re.findall(r'([a-g])((?:is|es)*)([\',]*)',body)
            first=None;ps=[]
            save=None
            for k,(l,acc,mk) in enumerate(notes):
                st,o=rel.note(l,mk)
                if k==0: save=(st,o)
                ps.append((st,o,acc.count('is')-acc.count('es')))
            rel.step,rel.oct=save  # chord: relative to first note
            ev.append({'p':ps,'d':dur,'tie':tie})
        elif body[0] in 'rRs' :
            ev.append({'p':None,'d':dur,'s':body[0]=='s'})
        else:
            l=body[0];acc=re.match(r'[a-g]((?:is|es)*)',body).group(1);mk=body[len(l)+len(acc):]
            st,o=rel.note(l,mk)
            if isrest: ev.append({'p':None,'d':dur});continue
            ev.append({'p':[(st,o,acc.count('is')-acc.count('es'))],'d':dur,'tie':tie})
    return ev
def split3(b):
    i=b.index('\\alternative');main=b[:i];alt=b[i:]
    # two inner blocks in alt
    blocks=[];d=0;st=None
    for k,ch in enumerate(alt):
        if ch=='{':
            d+=1
            if d==2:st=k
        elif ch=='}':
            if d==2:blocks.append(alt[st+1:k])
            d-=1
    return main,blocks[0],blocks[1]
out={}
for name,start in (('top',(0,5)),('middle',(0,4)),('bottom',(0,3))):  # c''=oct5? c'=4 , c=3
    b=block(name)
    b=b.replace('<< \\context Voice = "othervoice" {c\'4\\rest b e} e,2. >>',"c'4\\rest b e e,2.")
    m,a1,a2=split3(b)
    r=Rel(*start)
    out[name]=[parse(m,r),parse(a1,r),parse(a2,r)]
def bars(ev):
    t=0;B=[[]]
    for e in ev:
        B[-1].append(e);t+=e['d']
        if abs(t-3)<1e-6:B.append([]);t=0
        if abs(t-6)<1e-6:
            x=B[-1];B[-1]=x[3:];B[-1][0]['x']=x[:3];B.append([]);t=0
        assert t<3+1e-6 or t<6,(t,e)
    return [b for b in B if b]
NM='CDEFGAB'
def name(p):
    st,o,a=p;return NM[st]+('#'*a if a>0 else 'b'*-a)+str(o)
res={}
for v in out:
    res[v]=[[ [ ( [name(p) for p in e['p']] if e['p'] else 'r', e['d'], e.get('tie',False)) + ((tuple(([name(p) for p in y['p']] if y['p'] else 'r',y['d']) for y in e['x']),) if 'x' in e else ()) for e in bar] for bar in bars(part)] for part in out[v]]
    print(v,[len(x) for x in res[v]])
json.dump(res,open('g1.json','w'),ensure_ascii=False)
