"""Piano pieces (two staves, Mali 10.12): dev/pieces/<id>.json = {bars:[{rh:[up,down],lh:[up,down]}], marks:[...]}, voice = [{p:['F#4',..] or [] (rest), d:beats, t:tie}].
marks (Mali 10.12) — everything printed over the notes, kept apart from them; bars count from 1, beats from 0 (in quarters):
  {t:'dyn', at:[bar,beat], v:'pp'|'p'|'mp'|'mf'|'f'|'ff'}   dynamics, drawn between the staves; listening plays softer / louder from there
  {t:'slur', from:[bar,beat], to:[bar,beat]}                a slur (legato arc) over the melody; drawn only (the piano already plays it joined)
  {t:'cresc'|'dim', from:[bar,beat], to:[bar,beat]}         a hairpin < / > over the melody; listening grows / fades along it
The page's 'סימני ביצוע' switch hides all marks and plays without them (each event also carries its plain loudness).
melody(bars) -> the songs.js n string (right hand's upper voice, top note of a chord; tied notes written per bar)
play(bars)   -> what the page plays: events [midi,start,len,vel] for both hands (ties merged), melody attacks [[midi,len]] and their start times"""
import json,re,sys
LET='CDEFGAB';PC=[0,2,4,5,7,9,11]
def mid(n):
    l,a,o=re.match(r'([A-G])(#|b)?(\d)$',n).groups();return 12*(int(o)+1)+PC[LET.index(l)]+(1 if a=='#' else -1 if a=='b' else 0)
def top(p):return max(p,key=mid)
def melody(bars):
    out=[];pending=0;started=False
    for b in bars:
        for e in b['rh'][0]:
            if not e['p']:
                if started:pending+=e['d']
                continue
            if out and pending:out[-1]+=f' r{fmt(pending)}'
            pending=0;started=True
            out.append(f"{top(e['p'])} {fmt(e['d'])}")
    return ','.join(out)
def fmt(x):return str(int(x)) if abs(x-round(x))<1e-9 else str(x)
DYN={'pp':.88,'p':.94,'mp':.98,'mf':1,'f':1.1,'ff':1.18}   # gentle: the piano engine also darkens soft notes (lowpass by velocity), so a wide range sounded muffled (Mali 10.12)
HAIR=.12   # a hairpin grows (or fades back) by about a fifth
def order(bars):   # the bars in the order they are played: bar 'rep' '|:' = a repeat starts here, ':|' = go back after this bar (Mali 11.12, minuet)
    out=[];start=0;done=set()
    i=0
    while i<len(bars):
        b=bars[i];out.append(i)
        if b.get('rep')=='|:' and i not in done:start=i
        if b.get('rep')==':|' and i not in done:done.add(i);i=start;continue
        if b.get('rep')==':|':start=i+1
        i+=1
    return out
def play(bars,barLen,marks=()):
    seq=order(bars)
    if seq!=list(range(len(bars))):   # repeats: play the bars in order, and tell the page which drawn onset each played one is
        cnt=[];n=0
        for b in bars:
            ons={0.0}
            for h in ('rh','lh'):
                for v in b[h]:
                    t=0
                    for e in v:ons.add(round(t,3));t+=e['d']
            cnt.append((n,len(ons)));n+=len(ons)
        mcnt=[];m=0
        for b in bars:
            k=sum(1 for e in b['rh'][0] if e['p'] and not e.get('_tied'));mcnt.append((m,k));m+=k
        P=_play([bars[i] for i in seq],barLen,[])   # (marks with repeats: not needed yet)
        P['oseq']=[cnt[i][0]+j for i in seq for j in range(cnt[i][1])]
        P['mseq']=[mcnt[i][0]+j for i in seq for j in range(mcnt[i][1])]
        return P
    return _play(bars,barLen,marks)
def _play(bars,barLen,marks=()):
    dyn=sorted((m['at'][0],DYN[m['v']]) for m in marks if m['t']=='dyn')
    Q=lambda bb:(bb[0]-1)*barLen+bb[1]
    hp=sorted((Q(m['from']),Q(m['to']),m['t']) for m in marks if m['t'] in('cresc','dim'))
    def swell(q):   # extra loudness from the hairpins at quarter q: < goes 0 → +HAIR, > goes from where it starts back to 0
        v=0
        for a,z,t in hp:
            if q<a:break
            f=min(1,(q-a)/max(z-a,1e-6))
            if t=='cresc':v=HAIR*f if q<=z else 0
            else:
                st=v if v else HAIR*.6;v=st*(1-f) if q<=z else 0
        return v
    ev=[];open_={}   # (hand,voice,midi) -> the event a tie carries on
    q0=0
    for bno,b in enumerate(bars,1):
        for h in ('rh','lh'):
            for vi,v in enumerate(b[h]):
                q=q0
                for e in v:
                    tp=max(map(mid,e['p'])) if e['p'] else None
                    for p in e['p']:
                        m=mid(p);k=(h,vi,m)
                        if k in open_:x=open_.pop(k);x['l']+=e['d']
                        else:
                            mel=h=='rh' and vi==0 and m==tp
                            k_=([v for b_,v in dyn if b_<=bno] or [1])[-1]   # the dynamic in force at this bar
                            v0=.74 if mel else .5 if h=='rh' else .56
                            x={'m':m,'s':q,'l':e['d'],'v':round(min(1,v0*k_*(1+swell(q))),3),'v0':v0,'mel':mel};ev.append(x)
                        if e.get('t'):open_[k]=x
                    q+=e['d']
        q0+=barLen
    ev.sort(key=lambda x:(x['s'],x['m']))
    M=[x for x in ev if x['mel']]
    notes=[[x['m'],round((M[i+1]['s'] if i+1<len(M) else q0)-x['s'],3)] for i,x in enumerate(M)]
    oq=[]   # every moment something starts, in either hand (the same columns piano_sheet.js marks with rect.on)
    for i,b in enumerate(bars):
        ons={0.0}
        for h in ('rh','lh'):
            for v in b[h]:
                t=0
                for e in v:ons.add(round(t,3));t+=e['d']
        oq+=[round(i*barLen+t,3) for t in sorted(ons)]
    return {'oq':oq,'pn':[[x['m'],round(x['s'],3),round(x['l'],3),x['v'],x['v0']] for x in ev],'mt':[round(x['s'],3) for x in M],'notes':notes,'end':q0}
if __name__=='__main__':
    D=json.load(open(sys.argv[1]));b=D['bars'];print(melody(b));P=play(b,3,D['marks']);print(len(P['pn']),len(P['mt']),P['end']);print(P['notes'][:12])
