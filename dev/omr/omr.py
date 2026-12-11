#!/usr/bin/env python3
"""A first try at reading simple printed sheet music from a picture (one staff, one note at a time, treble clef).
Mali 11.12 — a test before turning it into JavaScript for the התווים שלי page.

    python3 omr.py IMAGE [--debug out.png]

Steps: find the five-line staves → take the lines out → find note heads (filled or hollow) → stems → bar lines →
pitch from the height on the staff, length from filled/hollow + stem → songs.js text ('C4 1,G4 2,…').
"""
import sys, cv2, numpy as np
from scipy import ndimage as ndi
from scipy.signal import find_peaks

LET = 'CDEFGAB'
DBG = False

def staves(g):
    """five evenly spaced dark rows = one staff → [(y of the 5 lines), spacing, x from, x to]"""
    ink = (255 - g.astype(np.float32))
    prof = ink.mean(1)
    pk, _ = find_peaks(prof, height=prof.max() * .25, distance=4)
    out, i = [], 0
    while i + 4 < len(pk):
        ys = pk[i:i + 5]; d = np.diff(ys)
        if d.min() > 4 and d.max() - d.min() <= max(2, .25 * d.mean()):
            s = d.mean()
            # how far the lines reach left and right
            band = (g[int(ys[0]):int(ys[-1]) + 1] < 215)
            cols = band[[int(y - ys[0]) for y in ys]].all(0)
            xs = np.where(cols)[0]
            if xs.max() - xs.min() < g.shape[1] * .4 or s < 8: i += 5; continue   # small pictures (thumbnails) are not the sheet
            out.append(dict(ys=[float(y) for y in ys], s=float(s), x0=int(xs.min()), x1=int(xs.max())))
            i += 5
        else:
            i += 1
    return out

def read(path, debug=None):
    im = cv2.imread(path); g = cv2.cvtColor(im, cv2.COLOR_BGR2GRAY)
    S = staves(g)
    dark = g < 205                           # ink (the staff lines here are light grey, ~185)
    black = g < 140                          # real black: heads, stems; not the grey chord letters above the staff
    res = []
    dbg = im.copy()
    for k, st in enumerate(S):
        s, ys = st['s'], st['ys']; top, bot = ys[0], ys[-1]
        y0, y1 = int(top - 4 * s), int(bot + 4 * s)
        y0 = max(0, y0); y1 = min(g.shape[0], y1)
        D = dark[y0:y1].copy(); B = black[y0:y1].copy()
        # take the staff lines out, but keep ink that goes on above and below them (heads, stems)
        lw = max(1, int(round(s * .12))); D0 = D.copy()
        for y in ys:
            r = int(round(y)) - y0
            for rr in range(r - lw - 1, r + lw + 2):
                if 0 <= rr < D.shape[0]:
                    up = D0[max(0, r - lw - 2)]; dn = D0[min(D.shape[0] - 1, r + lw + 2)]
                    keep = up | dn
                    D[rr] &= keep
        # note heads: fill hollow heads, then keep only blobs at least head-sized (letters and stems are thinner)
        F = ndi.binary_fill_holes(D)
        kh = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (max(3, int(s * .85)), max(3, int(s * .62))))
        O = cv2.morphologyEx(F.astype(np.uint8), cv2.MORPH_OPEN, kh)
        n, lab, stats, cent = cv2.connectedComponentsWithStats(O, 8)
        heads = []
        for i in range(1, n):
            x, y, w, h, a = stats[i]
            if DBG and abs(cent[i][1]+y0-ys[2])<4*s: print('cand',k,x,y+y0,w,h,a)
            if not (s * .7 <= w <= s * 2.0 and s * .55 <= h <= s * 1.4): continue
            if x + y0 * 0 < st['x0'] - 2 or x > st['x1']: continue
            cx, cy = cent[i]
            if not (top - y0 - 3.2 * s <= cy <= bot - y0 + 2.3 * s): continue   # from about C6 down to A3; lyrics and chord names sit outside
            # filled or hollow: how much of the blob is really dark in the original
            m = lab[y:y + h, x:x + w] == i
            fill = (D[y:y + h, x:x + w] & m).sum() / m.sum()
            heads.append(dict(cx=cx, cy=cy + y0, x=x, w=w, h=h, filled=fill > .82))
        # stems: a thin dark run of at least 2.5 spaces touching the head's right side (stem up) or left side (stem down)
        V = cv2.morphologyEx(D0.astype(np.uint8), cv2.MORPH_OPEN, cv2.getStructuringElement(cv2.MORPH_RECT, (1, int(s * 2.2))))
        def stem(hd):
            cyl = int(hd['cy'] - y0)
            for side, xs in (('up', range(hd['x'] + hd['w'] - 4, hd['x'] + hd['w'] + 3)), ('down', range(hd['x'] - 3, hd['x'] + 4))):
                for x in xs:
                    if not (0 <= x < V.shape[1]): continue
                    col = V[:, x]
                    rng = col[max(0, cyl - int(s * 3.6)):cyl] if side == 'up' else col[cyl:cyl + int(s * 3.6)]
                    if rng.sum() >= s * 2.2: return side
            return None
        # where the music starts: after the clef (the tall shape at the left) and the time signature (two digits, one over the other)
        nn, ll, ss, cc = cv2.connectedComponentsWithStats(D.astype(np.uint8), 8)
        start = st['x0']
        for i in range(1, nn):
            x, y, w, h, a = ss[i]
            if h > 4.5 * s and x < st['x0'] + 4 * s: start = max(start, x + w)
        for i in range(1, nn):
            x, y, w, h, a = ss[i]
            cyy = y + h / 2 + y0
            if start - s * .5 <= x <= start + 2.5 * s and 1.3 * s <= h <= 2.4 * s and (abs(cyy - (top + s)) < .6 * s or abs(cyy - (top + 3 * s)) < .6 * s) \
                    and not any(x - 2 <= hd['cx'] <= x + w + 2 for hd in heads if hd['filled'] and stem(hd)):
                start = max(start, x + w)   # a time-signature digit
            elif start - s * .5 <= x <= start + 2 * s and w <= 2.2 * s and abs(y + y0 - top) < .45 * s and abs(y + h + y0 - bot) < .45 * s \
                    and not any(x - 2 <= hd['cx'] <= x + w + 2 for hd in heads if hd['filled'] and stem(hd)):
                start = max(start, x + w)   # the two digits touching: exactly from the top line to the bottom line
        if DBG:
            for i in range(1, nn):
                x, y, w, h, a = ss[i]
                if x < st['x0'] + 8 * s and h > s * .8: print('comp', k, x, y + y0, w, h, round(h / s, 2), 'start', start)
        start += s * .3
        heads = [hd for hd in heads if hd['x'] > start]
        # hollow heads (half and whole notes): a small enclosed light hole, measured on the ink WITH the staff lines,
        # so a line or ledger line crossing the head doesn't open it; a line through it splits the hole in two → join them
        HO = ndi.binary_fill_holes(D0) & ~D0
        n2, l2, s2, c2 = cv2.connectedComponentsWithStats(HO.astype(np.uint8), 8)
        holes = []
        for i in range(1, n2):
            x, y, w, h, a = s2[i]
            if s * .25 <= w <= s * 1.1 and h <= s * .8 and a >= s * s * .04 and x > start:
                holes.append([x, y, x + w, y + h])
        holes.sort()
        merged = []
        for hb in holes:
            for m in merged:
                if abs((m[0] + m[2]) / 2 - (hb[0] + hb[2]) / 2) < s * .5 and min(abs(m[3] - hb[1]), abs(hb[3] - m[1])) < s * .45:
                    m[:] = [min(m[0], hb[0]), min(m[1], hb[1]), max(m[2], hb[2]), max(m[3], hb[3])]; break
            else:
                merged.append(list(hb))
        hollow = []
        for x0_, y0_, x1_, y1_ in merged:
            cx, cy = (x0_ + x1_) / 2, (y0_ + y1_) / 2
            if not (top - y0 - 3.2 * s <= cy <= bot - y0 + 2.3 * s): continue
            if (y1_ - y0_) > s * .9: continue
            w = int(s * 1.35)
            hollow.append(dict(cx=cx, cy=cy + y0, x=int(cx - w / 2), w=w, h=int(s), filled=False))
        heads = [hd for hd in heads if hd['filled'] and not any(abs(hd['cx'] - o['cx']) < s * .7 and abs(hd['cy'] - o['cy']) < s * .6 for o in hollow)] + hollow
        for hd in heads: hd['stem'] = stem(hd)
        # bar lines: a dark column from the top line to the bottom line and no further, with no head next to it
        bars = []
        for x in range(st['x0'] + int(s), st['x1'] + 1):
            c = V[int(top - y0) + 2:int(bot - y0) - 1, x]
            if c.size and c.mean() > .95 and not V[int(top - y0 - s * .8), x] and not V[int(bot - y0 + s * .8), x]:
                side = D[int(top - y0) + 2:int(bot - y0) - 1]
                lone = all(side[:, xx].mean() < .35 for xx in (x - 4, x + 4) if 0 <= xx < side.shape[1])   # nothing beside it: not part of a digit or the clef
                if lone and not any(abs(x - (hd['x'] + hd['w'])) < 6 or abs(x - hd['x']) < 6 for hd in heads):
                    if not bars or x - bars[-1] > s: bars.append(x)
        # a head with no stem that is filled = not a note (time signature digits, bar numbers); keep hollow ones (whole notes)
        notes = []
        for hd in sorted(heads, key=lambda h: h['cx']):
            if hd['filled'] and not hd['stem']: continue
            step = int(round((bot - hd['cy']) / (s / 2)))   # 0 = bottom line = E4
            d = 2 + 7 * 4 + step
            p = f"{LET[d % 7]}{d // 7}"
            q = 1 if hd['filled'] else (2 if hd['stem'] else 4)
            # dot: a small dark blob just right of the head
            xd = int(hd['x'] + hd['w'] + s * .2); yd = int(hd['cy'] - y0)
            win = B[max(0, yd - int(s * .5)):yd + int(s * .2), xd:xd + int(s * .7)]
            if win.size and win.sum() > s * s * .12 and not hd['stem'] == 'up': q *= 1.5
            notes.append(dict(p=p, q=q, x=hd['cx'], y=hd['cy'], stem=hd['stem'], filled=hd['filled']))
        res.append(dict(notes=notes, bars=bars, s=s, start=start))
        for nt in notes:
            cv2.circle(dbg, (int(nt['x']), int(nt['y'])), int(s * .8), (0, 160, 0) if nt['filled'] else (200, 100, 0), 2)
            cv2.putText(dbg, nt['p'], (int(nt['x']) - 14, int(top - s * 1.2)), cv2.FONT_HERSHEY_SIMPLEX, .45, (0, 0, 220), 1)
        for x in bars: cv2.line(dbg, (x, int(top) - 6), (x, int(bot) + 6), (220, 0, 220), 2)
    if debug: cv2.imwrite(debug, dbg)
    return S, res

if __name__ == '__main__':
    S, R = read(sys.argv[1], sys.argv[3] if len(sys.argv) > 3 else None)
    allnotes = []
    for k, r in enumerate(R):
        print(f"staff {k+1}: space {r['s']:.1f}px, music from x={r['start']:.0f}, bar lines at {r['bars']}, notes:", ' '.join(f"{n['p']}/{n['q']}" for n in r['notes']))
        allnotes += r['notes']
    print(','.join(f"{n['p']} {n['q']:g}" for n in allnotes))
