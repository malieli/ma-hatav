#!/usr/bin/env python3
"""Compare the reader's notes with the real notes (read by eye from each picture). Prints % right."""
import sys, difflib, importlib
TRUTH = {
 't1_twinkle': 'C4 1,C4 1,G4 1,G4 1,A4 1,A4 1,G4 2,F4 1,F4 1,E4 1,E4 1,D4 1,D4 1,C4 2,G4 1,G4 1,F4 1,F4 1,E4 1,E4 1,D4 2,G4 1,G4 1,F4 1,F4 1,E4 1,E4 1,D4 2,C4 1,C4 1,G4 1,G4 1,A4 1,A4 1,G4 2',
 't2_bye': 'G4 1.5,D4 1,F4 .5,E4 1.5,C4 1.5,G4 1,G4 .5,D4 1,F4 .5,E4 1.5,C4 1.5,G4 1,G4 .5,D4 1,F4 .5,E4 1,E4 .5,C4 1,C4 .5,G4 1,G4 .5,D4 1,F4 .5,E4 1.5,E4 1,C4 .5',
 't3_lightly': 'D5 1,B4 1,B4 2,C5 1,A4 1,A4 2,G4 1,A4 1,B4 1,C5 1,D5 1,D5 1,D5 2,D5 1,B4 1,B4 2,C5 1,A4 1,A4 2,G4 1,B4 1,D5 1,D5 1,G4 4,A4 1,A4 1,A4 1,A4 1,A4 1,B4 1,C5 2',
 # Silent Night, version 1 (bars 1-12) and version 2 is left out of scoring: read by eye, rests folded into the note before
 't4_silent': 'D5 .75,E5 .25,D5 .5,B4 1.5,D5 .75,E5 .25,D5 .5,B4 1.5,A5 1,A5 .5,F#5 1.5,G5 1,G5 .5,D5 1.5,E5 1,E5 .5,G5 .75,F#5 .25,E5 .5,D5 .75,E5 .25,D5 .5,B4 1.5,E5 1,E5 .5,G5 .75,F#5 .25,E5 .5,D5 .75,E5 .25,D5 .5,B4 1.5,A5 1,A5 .5,C6 .75,A5 .25,F#5 .5,G5 1.5,B5 1.5,G5 .75,D5 .25,B4 .5,D5 .75,C5 .25,A4 .5,G4 1.5,G4 1 r.5',
}
def score(name, txt):
    norm = lambda x: ' '.join(w if i == 0 else (w[0] + format(float(w[1:]), 'g') if w.startswith('r') else format(float(w), 'g')) for i, w in enumerate(x.split()))
    t = [norm(x) for x in TRUTH[name].split(',')]; o = [norm(x) for x in txt.split(',')] if txt else []
    sm = difflib.SequenceMatcher(a=t, b=o, autojunk=False)
    right = sum(b.size for b in sm.get_matching_blocks())
    pitch_ok = sum(b.size for b in difflib.SequenceMatcher(a=[x.split()[0] for x in t], b=[x.split()[0] for x in o], autojunk=False).get_matching_blocks())
    return right, pitch_ok, len(t), len(o)
if __name__ == '__main__':
    mod = importlib.import_module(sys.argv[1] if len(sys.argv) > 1 else 'omr2')
    for name in TRUTH:
        R = mod.read(name + '.png', f'd2_{name}.png'); ks, txt = mod.to_text(R)
        r, p, n, m = score(name, txt)
        print(f'{name:12s} key {ks:+d}  notes exactly right {r}/{n} ({100*r//n}%)  pitch right {p}/{n}  (read {m})')
