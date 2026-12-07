#!/usr/bin/env python3
"""Turn a sheet-music file into a תו-לי song, arranged the way Mali likes, and add it to the beta.

    python3 dev/import_song.py FILE --id ID --title "שם השיר" [options]
    FILE = MusicXML (.musicxml/.xml/.mxl), MIDI (.mid) or ABC (.abc). Needs: pip install music21
    MusicXML/ABC are best; MIDI has no pickup and no key spelling — check it, and give --pickup if the song starts before the bar.

What it does (the "Adding a new song" checklist in CLAUDE.md, done by a machine):
  1. reads the melody (the top note when there are chords; tied notes become one note),
  2. moves it to the key with the fewest sharps/flats that fits C4–A5 (or so it starts on --start),
  3. keeps the note values as written (Mali, 7.12: no more half speed); --double doubles them when asked,
  4. no rests: a rest is added to the note before it,
  5. no note crosses a bar line (there are no ties): a note that would cross is cut at the bar line and a short
     rest opens the next bar; the last note of the song ends at the end of its bar,
  6. marks it game:0 — it gets a page on the site but is NOT in the game's song list until Mali says so (remove game:0 then;
     site:0 does the opposite: in the game, no page),
  7. checks every bar adds up, then writes the song into beta/songs.js and a draft page into dev/song_pages.json
     (texts marked TODO — write them before showing Mali). --dry prints the result and writes nothing.
The copyright check is NOT done here: only import tunes that are folk/traditional or whose composer died 70+ years ago.
"""
import argparse, json, re, sys
from fractions import Fraction as Fr

ap = argparse.ArgumentParser()
ap.add_argument('file'); ap.add_argument('--id', required=True); ap.add_argument('--title', required=True)
ap.add_argument('--composer', default='לחן עממי', help="first part of the credit line, e.g. 'לחן עממי' or 'מוצרט'")
ap.add_argument('--holiday', default='', help='the holiday group on the list page (as in song_pages.json), empty = שירים נוספים')
ap.add_argument('--start', help='the note the song should start on, e.g. G4')
ap.add_argument('--bpm', type=int, default=100)
ap.add_argument('--pickup', help='length of the opening part-bar in beats of the file (MIDI files lose it), e.g. 1')
ap.add_argument('--part', type=int, default=0, help='which part holds the melody (0 = the first)')
ap.add_argument('--double', action='store_true', help='double every value (half speed) - off by default')
ap.add_argument('--dry', action='store_true')
A = ap.parse_args()

from music21 import converter, meter, key as m21key, interval, pitch as m21pitch, note as m21note, chord as m21chord

sc = converter.parse(A.file)
parts = getattr(sc, 'parts', None) or [sc]
part = parts[A.part].stripTies()
ts = (part.recurse().getElementsByClass(meter.TimeSignature) or [meter.TimeSignature('4/4')])[0]
NUM, DEN = ts.numerator, ts.denominator
UNIT = Fr(1)                          # lengths are counted in quarter notes, like every song in songs.js (bar:3 = three quarters, also for 6/8)
BAR = Fr(NUM * 4, DEN)                # bar length in quarter notes

# ---- 1. the melody: [pitch or None (rest), length in units], in order ----
ev = []
for el in part.flatten().notesAndRests:
    d = Fr(el.quarterLength).limit_denominator(48) / UNIT
    if d <= 0: continue                                   # grace notes
    if isinstance(el, m21note.Rest): ev.append([None, d])
    elif isinstance(el, m21chord.Chord): ev.append([max(el.pitches, key=lambda p: p.ps), d])
    else: ev.append([el.pitch, d])
first = next((m for m in part.getElementsByClass('Measure')), None)
pk = Fr(0)
if first is not None and first.paddingLeft:            # an opening part-bar (pickup)
    pk = BAR - Fr(first.paddingLeft).limit_denominator(48) / UNIT
if A.pickup is not None:                            # given by hand: drop the file's leading rests, use this
    while ev and ev[0][0] is None: ev.pop(0)
    pk = Fr(A.pickup)
while ev and ev[0][0] is None:                         # a song doesn't open with a rest: the pickup shrinks instead
    r = ev.pop(0)[1]; pk = (pk or BAR) - r
    if pk <= 0: pk = Fr(0)
assert ev, 'no notes found'

# ---- 2. key: the fewest sharps/flats that fits C4–A5 ----
# the key: the written key signature; major or minor by the last note (a song usually ends on its home note)
ksig = (part.recurse().getElementsByClass(m21key.KeySignature) or [None])[0]
try: guess = sc.analyze('key')
except Exception: guess = m21key.Key('C')
if ksig is None: k0 = guess
else:
    maj, mnr = ksig.asKey('major'), ksig.asKey('minor')
    last = next((p for p, _ in reversed(ev) if p is not None)).name
    k0 = maj if last == maj.tonic.name else mnr if last == mnr.tonic.name else (mnr if guess.mode == 'minor' else maj)
ps = [p.ps for p, _ in ev if p is not None]
def fits(shift): return min(ps) + shift >= 60 and max(ps) + shift <= 81
best = None
for shift in range(-14, 15):
    if A.start and ev[0][0].ps + shift != m21pitch.Pitch(A.start).ps: continue
    if not A.start and not fits(shift): continue
    for tonic in {m21pitch.Pitch(k0.tonic.ps + shift).name, m21pitch.Pitch(k0.tonic.ps + shift).getEnharmonic().name}:
        try: k1 = m21key.Key(tonic, k0.mode)
        except Exception: continue
        cost = (abs(k1.sharps) > 5, abs(k1.sharps), abs(shift))
        if best is None or cost < best[0]: best = (cost, shift, k1)
assert best, 'the melody does not fit C4–A5 (or does not start on --start) in any key'
_, SHIFT, K1 = best
t0 = m21pitch.Pitch(k0.tonic.name + '4'); t1 = m21pitch.Pitch(K1.tonic.name + '4')
while t1.ps - t0.ps > SHIFT: t1.octave -= 1
while t1.ps - t0.ps < SHIFT: t1.octave += 1
iv = interval.Interval(t0, t1)                       # e.g. F->G is a major second: Bb becomes C, not B#
def spell(p):
    q = p.transpose(iv)
    if q.accidental is not None and q.accidental.alter not in (-1, 0, 1): q = q.getEnharmonic()
    nm = q.step + {-1: 'b', 1: '#'}.get(int(q.accidental.alter) if q.accidental else 0, '')
    return f'{nm}{q.octave}', int(q.ps)

# ---- 3. half speed only when asked ----
dbl = A.double
if dbl: ev = [[p, d * 2] for p, d in ev]; pk *= 2   # the bar stays the same, so the song gets twice as many bars

# ---- 4. no rests: a rest goes to the note before it (a rest at the very end is just dropped) ----
while ev and ev[-1][0] is None: ev.pop()
mel = []
for p, d in ev:
    if p is None: mel[-1][1] += d
    else: mel.append([p, d])

# ---- 5. no note crosses a bar line ----
out = []                                            # [name, length, rest after it]
pos = (BAR - pk) % BAR if pk else Fr(0)             # where in the bar we are
for i, (p, d) in enumerate(mel):
    room = BAR - pos
    nm, _ = spell(p)
    if d <= room: out.append([nm, d, Fr(0)]); pos = (pos + d) % BAR; continue
    last = i == len(mel) - 1
    rest = Fr(0) if last else min(d - room, BAR)    # the rest that opens the next bar (never longer than a bar)
    if not last and d - room > BAR:                 # a very long note: the rest fills one bar at most, move on
        rest = (d - room) % BAR or BAR
    out.append([nm, room, rest]); pos = rest % BAR

# ---- 6. check every bar ----
def bars(seq):
    b, cur, first = [], Fr(0), bool(pk)
    for nm, d, r in seq:
        cur += d
        lim = pk if first and pk else BAR
        assert cur <= lim, f'a note crosses a bar line near {nm}'
        if cur == lim: b.append(cur); cur = Fr(0); first = False
        if r: cur += r; assert cur <= BAR, f'a rest crosses a bar line after {nm}'
        if cur == BAR: b.append(cur); cur = Fr(0)
    return b, cur
nb, tail = bars(out)
fmt = lambda x: (f'{float(x):g}'.lstrip('0') if x < 1 else f'{float(x):g}')
n = ','.join(f'{nm} {fmt(d)}' + (f' r{fmt(r)}' if r else '') for nm, d, r in out)
lo = min(spell(p)[1] for p, _ in mel); hi = max(spell(p)[1] for p, _ in mel)
# the keys offered on the song page (Mali's rules: 3 keys, few sharps/flats, not too low): the written key first, then two more
# with at most 2 sharps/flats that keep the melody inside C4–A5, the closest first. '+' / '-' = move up / down when that isn't the nearest way.
MAJ = {'C': 0, 'G': 7, 'D': 2, 'F': 5, 'Bb': 10}; KS = {'C': 0, 'G': 1, 'D': 2, 'F': -1, 'Bb': -2}
def offer_keys(ks, lo, hi):
    names = {0: 'C', 1: 'G', 2: 'D', 3: 'A', 4: 'E', -1: 'F', -2: 'Bb', -3: 'Eb', -4: 'Ab'}
    k0 = names.get(ks)
    if k0 is None: return None
    pc0 = {'C': 0, 'G': 7, 'D': 2, 'A': 9, 'E': 4, 'F': 5, 'Bb': 10, 'Eb': 3, 'Ab': 8}[k0]
    opts = []
    for k, pc in MAJ.items():
        if k == k0: continue
        near = (pc - pc0 + 6) % 12 - 6
        for sh in {near, near + 12 if near < 0 else near, near - 12 if near > 0 else near}:
            if lo + sh < 60 or hi + sh > 81: continue
            tag = '' if sh == near else ('+' if sh > 0 else '-')
            opts.append((abs(KS[k]), abs(sh), k + tag))
    out, seen = [k0], set()
    for _, _, k in sorted(opts):
        if k.rstrip('+-') in seen: continue
        seen.add(k.rstrip('+-')); out.append(k)
        if len(out) == 3: break
    return out if len(out) > 1 else None
HEB = {'C': 'דו', 'D': 'רה', 'E': 'מי', 'F': 'פה', 'G': 'סול', 'A': 'לה', 'B': 'סי'}
tn = K1.tonic.name.replace('-', 'b')
kname = HEB[tn[0]] + {'b': '♭', '#': '♯'}.get(tn[1:], '') + (" מז'ור" if K1.mode == 'major' else ' מינור')
KEYS = offer_keys(K1.sharps, lo, hi)
song = f"{{id:'{A.id}',t:'{A.title}',m:'{NUM}/{DEN}',ks:{K1.sharps},bar:{fmt(BAR)},pk:{fmt(pk) if pk else 0},game:0,c:'{A.composer}" + (f" · {A.holiday}" if A.holiday else '') + f"',bpm:{A.bpm}," + (f"keys:{KEYS}," if KEYS else '') + f"n:'{n}'}},"

md = sc.metadata
who = (md.composer if md and md.composer else '') or ''
print(f'composer in the file: {who or "(none)"} — check the copyright before adding (folk, or died 70+ years ago)')
print(f'{A.title}: {NUM}/{DEN}, {kname} (ks {K1.sharps}, moved {SHIFT:+d} semitones), range {m21pitch.Pitch(lo).nameWithOctave}–{m21pitch.Pitch(hi).nameWithOctave}, '
      f'{"doubled values, " if dbl else ""}pickup {fmt(pk) if pk else 0}, {len(out)} notes, {len(nb)} full bars' + (f' + {fmt(tail)} at the end' if tail else ''))
print(song)
if A.dry: sys.exit()

# ---- write: the song into beta/songs.js, a draft page into dev/song_pages.json ----
p = 'beta/songs.js'; s = open(p).read()
assert f"id:'{A.id}'" not in s, f'a song with id {A.id} already exists'
i = s.rindex('];'); head = s[:i].rstrip(); head += '' if head.endswith((',', '[')) else ','
s = head + '\n ' + song + '\n' + s[i:]; open(p, 'w').write(s)
p = 'dev/song_pages.json'; d = json.load(open(p))
d[A.id] = {'title': f'{A.title} – תווים לילדים עם שמות התווים', 'description': 'TODO', 'h1': f'{A.title} – תווים', 'key': kname,
           'holiday': A.holiday, 'intro': 'TODO', 'about': 'TODO'}
json.dump(d, open(p, 'w'), ensure_ascii=False, indent=2); open(p, 'a').write('\n')
print('added to beta/songs.js and dev/song_pages.json — write the TODO texts, then: python3 dev/song_pages.py && python3 dev/stamp.py beta')
