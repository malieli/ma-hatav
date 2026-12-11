import sys, re, difflib; sys.path.insert(0, '/home/claude/omr'); import omr2
T = {
 'hb-1': 'G4 .75,G4 .25,A4 1,G4 1,C5 1,B4 2,G4 .75,G4 .25,A4 1,G4 1,D5 1,C5 2,G4 .75,G4 .25,G5 1,E5 1,C5 1,B4 1,A4 1,F5 .75,F5 .25,E5 1,C5 1,D5 1,C5 2,'
         'F4 .75,F4 .25,G4 1,F4 1,Bb4 1,A4 2,F4 .75,F4 .25,G4 1,F4 1,C5 1,Bb4 2,F4 .75,F4 .25,F5 1,D5 1,Bb4 1,A4 1,G4 1,Eb5 .75,Eb5 .25,D5 1,Bb4 1,C5 1,Bb4 2,'
         'D4 .75,D4 .25,E4 1,D4 1,G4 1,F#4 2,D4 .75,D4 .25,E4 1,D4 1,A4 1,G4 2,D4 .75,D4 .25,D5 1,B4 1,G4 1,F#4 1,E4 1,C5 .75,C5 .25,B4 1,G4 1,A4 1,G4 2',
 'b9-1': 'E5 2,F5 1,G5 1,G5 1,F5 1,E5 1,D5 1,C5 1,C5 1,D5 1,E5 1,E5 2,D5 2,E5 2,F5 1,G5 1,G5 1,F5 1,E5 1,D5 1,C5 1,C5 1,D5 1,E5 1,D5 2,C5 2,'
         'D5 2,E5 1,C5 1,D5 1,D5 1,E5 1,C5 1,D5 1,F5 1,E5 1,D5 1,C5 1,D5 1,G5 2,E5 1,E5 1,F5 1,G5 1,G5 1,F5 1,E5 1,D5 1,C5 1,C5 1,D5 1,E5 1,D5 2,C5 2',
 'l3-1': 'G5 1,G5 1,F5 1,Eb5 1,Eb5 1,D5 1,Eb5 1,D5 1,Eb5 1,F5 1,G5 2,F5 1,G5 1,G5 1,F5 1,Eb5 1,Eb5 1,D5 1,G5 1,F5 1,Eb5 1,D5 1,Eb5 3,'
         'Eb5 1,D5 1,Eb5 1,D5 1,Eb5 1,Eb5 .5,F5 .5,G5 1,F5 1,F5 .5,Eb5 .5,D5 1,F5 1,Eb5 1,Eb5 .5,F5 .5,G5 1,Eb5 1,Eb5 .5,D5 .5,Eb5 1,Eb5 .5,D5 .5,Eb5 1,F5 1,G5 1,F5 1,F5 .5,Eb5 .5,D5 1,F5 1,Eb5 3,'
         'Eb5 1,F5 .5,Eb5 .5,D5 1,Eb5 1,F5 .5,Eb5 .5,D5 1,Eb5 .5,F5 .5,G5 .5,F5 .5,Eb5 1,G5 1,F5 3,Eb5 1,F5 .5,Eb5 .5,D5 1,Eb5 1,F5 .5,Eb5 .5,D5 1,Eb5 .5,F5 .5,G5 .5,F5 .5,Eb5 1,D5 1,Eb5 3',
}
P = lambda t: [(m.group(1), float(m.group(2))) for x in t.split(',') for m in [re.match(r'\s*([A-G](?:#|b)?\d)\s+(\d*\.?\d+)', x)] if m]
for k, v in T.items():
    R = omr2.read(f'/home/claude/omr/new/{k}.png', f'/home/claude/omr/new/d_{k}.png'); ks, txt = omr2.to_text(R)
    t, o = P(v), P(txt)
    ex = sum(b.size for b in difflib.SequenceMatcher(a=t, b=o, autojunk=False).get_matching_blocks())
    pt = sum(b.size for b in difflib.SequenceMatcher(a=[x[0] for x in t], b=[x[0] for x in o], autojunk=False).get_matching_blocks())
    print(f'{k:6s} staves {len(R)}  exact {ex}/{len(t)} ({100*ex//len(t)}%)  pitch {pt}/{len(t)}  read {len(o)}')
