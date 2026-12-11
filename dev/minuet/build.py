"""Minuet in G, both hands (Mali 11.12) — typed from Mutopia anna-magdalena-04.ly (Bach-Gesellschaft, public domain),
checked against its PDF (anna-magdalena-04-a4.pdf). Ornaments (mordents, prall, the grace note in bar 8) left out, as in the one-line version.
Each bar: RH up | RH down || LH up | LH down.  Note = PITCH:len, chord = A+B:len, rest = r:len, [ ] = one beam (as in the source).
Repeats: bar numbers in REP (|: at start, :| at end) — both parts repeat."""
import json,re,os
B=r'''
D5:1 [G4:.5 A4:.5 B4:.5 C5:.5] | || G3+B3+D4:2 A3:1 |
D5:1 G4:1 G4:1 | || B3:3 |
E5:1 [C5:.5 D5:.5 E5:.5 F#5:.5] | || C4:3 |
G5:1 G4:1 G4:1 | || B3:3 |
C5:1 [D5:.5 C5:.5 B4:.5 A4:.5] | || A3:3 |
B4:1 [C5:.5 B4:.5 A4:.5 G4:.5] | || G3:3 |
F#4:1 [G4:.5 A4:.5 B4:.5 G4:.5] | || D4:1 B3:1 G3:1 |
A4:3 | || D4:1 [D3:.5 C4:.5 B3:.5 A3:.5] |
D5:1 [G4:.5 A4:.5 B4:.5 C5:.5] | || B3:2 A3:1 |
D5:1 G4:1 G4:1 | || G3:1 B3:1 G3:1 |
E5:1 [C5:.5 D5:.5 E5:.5 F#5:.5] | || C4:3 |
G5:1 G4:1 G4:1 | || B3:1 [C4:.5 B3:.5 A3:.5 G3:.5] |
C5:1 [D5:.5 C5:.5 B4:.5 A4:.5] | || A3:2 F#3:1 |
B4:1 [C5:.5 B4:.5 A4:.5 G4:.5] | || G3:2 B3:1 |
A4:1 [B4:.5 A4:.5 G4:.5 F#4:.5] | || C4:1 D4:1 D3:1 |
G4:3 | || G3:2 G2:1 |
B5:1 [G5:.5 A5:.5 B5:.5 G5:.5] | || G3:3 |
A5:1 [D5:.5 E5:.5 F#5:.5 D5:.5] | || F#3:3 |
G5:1 [E5:.5 F#5:.5 G5:.5 D5:.5] | || E3:1 G3:1 E3:1 |
C#5:1 [B4:.5 C#5:.5] A4:1 | || A3:2 A2:1 |
[A4:.5 B4:.5 C#5:.5 D5:.5 E5:.5 F#5:.5] | || A3:3 |
G5:1 F#5:1 E5:1 | || B3:1 D4:1 C#4:1 |
F#5:1 A4:1 C#5:1 | || D4:1 F#3:1 A3:1 |
D5:3 | || D4:1 D3:1 C4:1 |
D5:1 [G4:.5 F#4:.5] G4:1 | || r:1 D4:2 | B3:2 B3:1
E5:1 [G4:.5 F#4:.5] G4:1 | || r:1 E4:2 | C4:2 C4:1
D5:1 C5:1 B4:1 | || B3:1 A3:1 G3:1 |
[A4:.5 G4:.5 F#4:.5 G4:.5] A4:1 | || D4:2 r:1 |
[D4:.5 E4:.5 F#4:.5 G4:.5 A4:.5 B4:.5] | || r:1 r:1 F#3:1 | D3:3
C5:1 B4:1 A4:1 | || E3:1 G3:1 F#3:1 |
[B4:.5 D5:.5] G4:1 F#4:1 | || G3:1 B2:1 D3:1 |
G4:3 | B3+D4:3 || G3:1 D3:1 G2:1 |
'''
REP={1:'|:',16:':|',17:'|:',32:':|'}
def voice(t):
    out=[];beam=False
    for tok in t.split():
        st=tok.startswith('[');tok=tok.lstrip('[');en=tok.endswith(']');tok=tok.rstrip(']')
        p,d=tok.split(':');e={'p':[] if p=='r' else p.split('+'),'d':float(d)}
        if st:e['bm']=1          # beam starts
        if en:e['bm']=2          # beam ends
        out.append(e)
    return out
bars=[]
for i,line in enumerate([l for l in B.strip().split('\n') if l.strip()],1):
    r,l=line.split('||');ru,rd=r.split('|');lu,ld=l.split('|')
    b={'rh':[voice(ru),voice(rd)],'lh':[voice(lu),voice(ld)]}
    for h in ('rh','lh'):
        for v in b[h]:
            s=sum(e['d'] for e in v)
            assert s in (0,3),(i,h,s)
    bars.append(b)
for n,k in REP.items():bars[n-1]['rep']=k   # '|:' repeat starts with this bar, ':|' go back after it
assert len(bars)==32
json.dump({'bars':bars,'marks':[]},open(os.path.join(os.path.dirname(__file__),'..','pieces','minuet-in-g-2h.json'),'w'),ensure_ascii=False)
# check: the right hand's top line = the one-line version in beta/songs.js
import sys;sys.path.insert(0,os.path.join(os.path.dirname(__file__),'..','pieces'));import piece
mel=piece.melody(bars);S=open(os.path.join(os.path.dirname(__file__),'..','..','beta','songs.js')).read()
one=re.search(r"id:'minuet-in-g'.*?n:'([^']*)'",S).group(1);one=re.sub(r' (\|\||\|:|:\||\[1|\[2)','',one)
a=[x.split()[:2] for x in mel.split(',')];b2=[x.split()[:2] for x in one.split(',')]
print('melody notes',len(a),len(b2),'SAME' if [(p,float(d)) for p,d in a]==[(p,float(d)) for p,d in b2] else 'DIFF')
