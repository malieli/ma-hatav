#!/usr/bin/env python3
"""Run the reader on the site's own PDFs (rendered to pictures) and compare with beta/songs.js — the exact notes."""
import re, glob, os, sys, difflib
sys.path.insert(0, '/home/claude/omr'); import omr2
js = open('/home/claude/ma-hatav/beta/songs.js').read()
def truth(id_):
    m = re.search(r"\{id:'" + re.escape(id_) + r"'.*?\bn:'([^']*)'", js, re.S)
    if not m: return None
    out = []
    for t in m.group(1).split(','):
        t = t.strip(); mm = re.match(r'^([A-G](?:#|b)?\d)\s+(\d*\.?\d+)(?:\s+r(\d*\.?\d+))?', t)
        if mm: out.append((mm.group(1), float(mm.group(2))))
    return out
def parse(txt):
    out = []
    for t in txt.split(','):
        mm = re.match(r'^([A-G](?:#|b)?\d)\s+(\d*\.?\d+)', t.strip())
        if mm: out.append((mm.group(1), float(mm.group(2))))
    return out
tot = [0, 0, 0]
rows = []
for id_ in sorted({os.path.basename(f).rsplit('-', 1)[0] for f in glob.glob('/tmp/sitepdf/*.png') if f.rsplit('-', 1)[1][:-4].isdigit()}):
    T = truth(id_)
    if not T: continue
    R = []
    for f in sorted([f for f in glob.glob(f'/tmp/sitepdf/{id_}-*.png') if f.rsplit('-', 1)[1][:-4].isdigit()], key=lambda f: int(f.rsplit('-', 1)[1][:-4])):
        R += omr2.read(f, f'/tmp/sitepdf/dbg_{os.path.basename(f)}' if '--dbg' in sys.argv else None)
    ks, txt = omr2.to_text(R); O = parse(txt)
    ex = sum(b.size for b in difflib.SequenceMatcher(a=T, b=O, autojunk=False).get_matching_blocks())
    pt = sum(b.size for b in difflib.SequenceMatcher(a=[t[0] for t in T], b=[o[0] for o in O], autojunk=False).get_matching_blocks())
    rows.append((id_, ex, pt, len(T), len(O)))
    tot[0] += ex; tot[1] += pt; tot[2] += len(T)
for r in sorted(rows, key=lambda r: r[1] / r[3]):
    print(f'{r[0]:28s} exact {r[1]:3d}/{r[3]:3d} ({100*r[1]//r[3]:3d}%)  pitch {r[2]:3d}  read {r[4]}')
print(f'TOTAL exact {tot[0]}/{tot[2]} ({100*tot[0]//tot[2]}%)  pitch {tot[1]}/{tot[2]} ({100*tot[1]//tot[2]}%)')
