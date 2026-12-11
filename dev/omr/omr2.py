#!/usr/bin/env python3
"""Reading simple printed sheet music from a picture — version 2 (Mali 11.12).
Stems first: almost every note has a stem, and its head sits at one end of it, so we find the stems and then
look for a head at the right end; a head with no stem is a whole note. Then flags/beams (eighths, sixteenths),
dots, rests, the key signature and accidentals.

    python3 omr2.py IMAGE [--debug out.png]          one staff per line (one instrument)
Output: songs.js text  'G4 1.5,D4 1,F4 .5,…' (+ the key signature and a guessed meter).
"""
import sys, cv2, numpy as np
from scipy import ndimage as ndi
from scipy.signal import find_peaks

LET = 'CDEFGAB'
DBG = False
SH, FL = [3, 0, 4, 1, 5, 2, 6], [6, 2, 5, 1, 4, 0, 3]   # letters made sharp / flat by the key signature, in order

def staves(g):
    """five evenly spaced dark rows = one staff. Other dark rows (beams, text) may sit between them, so for each row
    we look for four more at the same spacing instead of taking five rows in a row."""
    ink = 255 - g.astype(np.float32); prof = ink.mean(1)
    pk, _ = find_peaks(prof, height=prof.max() * .2, distance=4)
    out, used = [], set()
    for a in range(len(pk)):
        if pk[a] in used: continue
        found = None
        for b in range(a + 1, min(a + 4, len(pk))):
            d = pk[b] - pk[a]
            if not 5 <= d <= 45: continue
            ys = [pk[a], pk[b]]; ok = True
            for k in (2, 3, 4):
                dd = (ys[-1] - ys[0]) / (len(ys) - 1)
                want = ys[-1] + dd; near = [p for p in pk if abs(p - want) <= max(2, .2 * dd)]
                if not near: ok = False; break
                ys.append(min(near, key=lambda p: abs(p - want)))
            if ok and np.ptp(np.diff(ys)) > max(2, .25 * np.mean(np.diff(ys))): ok = False
            if ok: found = ys; break
        if not found: continue
        ys = np.array(found, float); s = float(np.diff(ys).mean())
        band = g[int(ys[0]):int(ys[-1]) + 1] < 215
        xs = np.where(band[[int(y - ys[0]) for y in ys]].all(0))[0]
        run = max((len(r_) for r_ in np.split(xs, np.where(np.diff(xs) > 3)[0] + 1)), default=0) if len(xs) else 0
        if run > g.shape[1] * .4 and s >= 6 and not any(o['ys'][0] - 2 * o['s'] < ys[2] < o['ys'][-1] + 2 * o['s'] for o in out):
            out.append(dict(ys=[float(y) for y in ys], s=s, x0=int(xs.min()), x1=int(xs.max())))
            used.update(int(y) for y in found)
    return out

def unline(M, ys, y0, lw):
    """take the staff lines out of a mask, keeping ink that continues above or below the line (heads, stems)"""
    R = M.copy()
    for y in ys:
        r = int(round(y)) - y0
        for rr in range(r - lw - 1, r + lw + 2):
            if 0 <= rr < R.shape[0]:
                R[rr] &= M[max(0, r - lw - 2)] | M[min(R.shape[0] - 1, r + lw + 2)]
    return R

def ellipse(h, w):
    yy, xx = np.mgrid[-h:h + 1, -w:w + 1]
    return (yy / max(h, .5)) ** 2 + (xx / max(w, .5)) ** 2 <= 1

def read_staff(g, st, k, dbg=None, min_start=0):
    s, ys = st['s'], st['ys']; top, bot = ys[0], ys[-1]
    y0 = max(0, int(top - 5 * s)); y1 = min(g.shape[0], int(bot + 5 * s))
    G = g[y0:y1]
    D0 = G < 205; L0 = G < 232
    lw = max(1, int(round(s * .12)))
    D = unline(D0, ys, y0, lw); L = unline(L0, ys, y0, lw)
    T, B = top - y0, bot - y0                      # staff top / bottom inside the crop
    hw, hh = s * .62, s * .5                        # half width / half height of a note head
    # ---- stems: thin vertical runs of 2.5+ spaces
    V = cv2.morphologyEx(D0.astype(np.uint8), cv2.MORPH_OPEN, cv2.getStructuringElement(cv2.MORPH_RECT, (1, int(s * 2.0))))
    n, lab, sts, _ = cv2.connectedComponentsWithStats(V, 8)
    stems = []
    for i in range(1, n):
        x, y, w, h, a = sts[i]
        if w <= max(3, s * .6) and h >= s * 2.0 and x > st['x0'] + s:
            stems.append(dict(x0=x, x1=x + w - 1, t=y, b=y + h - 1, w=w))
    ell = ellipse(int(round(hh)), int(round(hw)))
    def ink_at(M, cx, cy):
        h2, w2 = ell.shape[0] // 2, ell.shape[1] // 2
        yi, xi = int(round(cy)), int(round(cx))
        if yi - h2 < 0 or xi - w2 < 0 or yi + h2 + 1 > M.shape[0] or xi + w2 + 1 > M.shape[1]: return 0
        return (M[yi - h2:yi + h2 + 1, xi - w2:xi + w2 + 1] & ell).sum() / ell.sum()
    # bar lines: top line to bottom line, no further, nothing beside them
    bars = []
    for sm in stems:
        if sm['t'] < T + s * .4 and sm['b'] > B - s * .4 and (abs(sm['t'] - T) < s * .4 or sm['t'] < T - 3 * s) and (abs(sm['b'] - B) < s * .4 or sm['b'] > B + 3 * s):   # one staff, or the whole system
            side = D[int(T) + 2:int(B) - 1]
            lone = all(side[:, xx].mean() < .35 for xx in (sm['x0'] - 3, sm['x1'] + 3) if 0 <= xx < side.shape[1])
            headed = max(ink_at(L, sm['x0'] - hw + .5 + dx, sm['b'] - s * .2 + dy) for dx in (-1, 0, 1) for dy in range(-int(s * .5), int(s * .5) + 1)) > .3 or \
                     max(ink_at(L, sm['x1'] + hw - .5 + dx, sm['t'] + s * .2 + dy) for dx in (-1, 0, 1) for dy in range(-int(s * .5), int(s * .5) + 1)) > .3
            if lone and not headed: sm['bar'] = True; bars.append((sm['x0'] + sm['x1']) / 2)
    stems = [sm for sm in stems if not sm.get('bar') and sm['w'] <= max(3, s * .4)]
    # where the music starts: after the clef (tall shape at the left), key signature and time signature
    nn, ll, ss, cc = cv2.connectedComponentsWithStats(D.astype(np.uint8), 8)
    clef = st['x0']; tall = 0
    for i in range(1, nn):
        x, y, w, h, a = ss[i]
        if x < st['x0'] + 3.2 * s and 1.8 * s <= h <= 8.5 * s and w > .45 * s and y + h > T - s and y < B + s:   # not the brace or the system line
            clef = max(clef, x + w); tall = max(tall, h)
    for i in range(1, nn):   # the bass clef's two dots
        x, y, w, h, a = ss[i]
        if clef - .3 * s <= x <= clef + .6 * s and h < .6 * s and T <= y <= B: clef = max(clef, x + w)
    bass = 0 < tall < 4.5 * s
    base = 2 * 7 + 4 if bass else 4 * 7 + 2          # the bottom line: G2 in bass clef, E4 in treble
    # key signature and time signature: compact shapes right after the clef, until the first note-like shape
    def widths(m):
        q = max(1, m.shape[0] // 4)
        return m[:q].any(0).sum(), m[-q:].any(0).sum()
    start = clef; keysig = []
    for i in sorted(range(1, nn), key=lambda i: ss[i][0]):
        x, y, w, h, a = ss[i]
        if x + w <= clef or h < s: continue
        if x > start + 1.6 * s: break
        m = ll[y:y + h, x:x + w] == i; wt, wb = widths(m)
        if DBG: print('after-clef', k, x, y + y0, w, h, 'h/s', round(h / s, 2), 'w/s', round(w / s, 2), 'wt', wt, 'wb', wb, 'fill', round(a / (w * h), 2), 'T', round(T + y0), kind(m, s))
        if (wb >= .9 * s and wt <= .45 * s) or (wt >= .9 * s and wb <= .45 * s): break   # a note: head at one end, stem at the other
        if 1.6 * s <= h <= 4.6 * s and w <= 1.8 * s and y + y0 > top - 2 * s and y + h + y0 < bot + 2 * s:
            start = max(start, x + w)
            if 2.2 * s <= h <= 2.95 * s and w <= 1.3 * s and a < .6 * w * h: keysig.append(kind(m, s))   # time-signature digits are shorter (2) or joined (4)
    start += s * .2
    start = max(start, min_start)
    # ---- heads at stem ends
    notes = []
    for sm in stems:
        if sm['x0'] < start: continue
        best = None
        for side, cx, cy in (('up', sm['x0'] - hw + .5, sm['b'] - s * .2), ('down', sm['x1'] + hw - .5, sm['t'] + s * .2)):
            # search a little around the expected place
            for dy in np.arange(-s * .6, s * .61, 1):
                for dx in (-2, -1, 0, 1, 2):
                    v = ink_at(L, cx + dx, cy + dy)
                    if best is None or v > best[0]:
                        r_ = L[int(round(cy + dy))] if 0 <= int(round(cy + dy)) < L.shape[0] else None
                        if r_ is not None and r_[max(0, int(cx + dx - 1.6 * s)):int(cx + dx + 1.6 * s)].mean() > .92: continue   # a beam, not a head
                        best = (v, side, cx + dx, cy + dy)
        if best is None or best[0] < .35: continue      # no head: a stem of something else
        colx = L[max(0, int(best[3] - 1.5 * s)):int(best[3] + 1.5 * s), int(best[2])]
        if colx.size and colx.mean() > .95: continue    # ink straight up and down: a thick bar line, not a head
        if sm['b'] - sm['t'] < s * 2.3: continue        # too short for a note's stem (a letter, a dynamic like 'p')
        v, side, cx, cy = best
        if cx > st['x1'] - .6 * s or any(abs(cx - b_) < .7 * s for b_ in bars): continue   # at the end line / a bar line
        # refine the height: centre of the head's ink (stem columns left out)
        x_a, x_b = int(cx - hw * .8), int(cx + hw * .8)
        win = L[int(cy - s * .8):int(cy + s * .8), x_a:x_b].copy()
        if side == 'up': win[:, max(0, sm['x0'] - x_a - 1):] = False
        else: win[:, :max(0, sm['x1'] - x_a + 2)] = False
        rows = np.where(win.any(1))[0]
        if len(rows): cy = int(cy - s * .8) + (rows.min() + rows.max()) / 2
        # filled or hollow: the middle of the head
        inner = ellipse(max(1, int(hh * .55)), max(1, int(hw * .5)))
        yi, xi = int(round(cy)), int(round(cx)); h2, w2 = inner.shape[0] // 2, inner.shape[1] // 2
        cbox = G[yi - h2:yi + h2 + 1, xi - w2:xi + w2 + 1]
        col = G[int(cy - hh * .5):int(cy + hh * .5) + 1, int(cx) - 1:int(cx) + 2].mean(1)
        filled = cbox.shape == inner.shape and (cbox[inner] < 115).mean() > .6 and (col > 160).mean() < .25   # hollow: light inside, even with a line through it
        sm.update(side=side, cx=cx, cy=cy, filled=bool(filled), heads=[(cx, cy)])
        # more heads on the same stem (a chord): further along the stem, or on the other side of it (seconds)
        span = (sm['b'] - sm['t']) - 2.6 * s
        dirn_ = -1 if side == 'up' else 1
        yy = cy + dirn_ * s * .5
        while abs(yy - cy) <= span + s * .2:
            for cx2 in (cx, (sm['x1'] + hw - .5) if side == 'up' else (sm['x0'] - hw + .5)):
                if ink_at(L, cx2, yy) > .62 and all(abs(yy - h_[1]) > s * .42 or abs(cx2 - h_[0]) > hw for h_ in sm['heads']):
                    r_ = L[int(round(yy))]
                    if r_[max(0, int(cx2 - 1.6 * s)):int(cx2 + 1.6 * s)].mean() > .92: continue
                    best2 = max((ink_at(L, cx2, yy + d_), yy + d_) for d_ in np.arange(-s * .3, s * .31, 1))
                    colx = L[max(0, int(best2[1] - 1.5 * s)):int(best2[1] + 1.5 * s), int(cx2)]
                    if colx.size and colx.mean() > .95: continue
                    if all(abs(best2[1] - h_[1]) > s * .8 or abs(cx2 - h_[0]) > hw for h_ in sm['heads']) and best2[0] > .62:
                        sm['heads'].append((cx2, best2[1]))
            yy += dirn_ * s * .5
        notes.append(sm)
    # ---- flags and beams at the other end of the stem
    for sm in notes:
        tip = sm['t'] if sm['side'] == 'up' else sm['b']
        dirn = 1 if sm['side'] == 'up' else -1          # from the tip towards the head
        xs_, xe_ = sm['x0'], sm['x1']
        # beams: thick horizontal ink touching the stem near the tip, going left and/or right for 1+ space
        cnt = 0; y = tip; ylim = tip + dirn * s * 2.2
        in_beam = False; seen = 0
        yy = tip
        while (yy - ylim) * dirn < 0:
            row = D[int(yy)] if 0 <= int(yy) < D.shape[0] else None
            if row is None: break
            left = row[max(0, int(xs_ - s * 1.1)):xs_].mean() if xs_ > 0 else 0
            right = row[xe_ + 1:int(xe_ + s * 1.1)].mean()
            on = left > .85 or right > .85
            if on and not in_beam: cnt += 1
            in_beam = on; yy += dirn
        flag = False
        if cnt == 0:
            # a flag: ink to the right of the stem near the tip that doesn't reach far
            if sm['side'] == 'up':
                reg = D[int(tip):int(tip + s * 2.2), xe_ + 1:int(xe_ + s * 1.1)]
            else:
                reg = D[int(tip - s * 2.2):int(tip), xe_ + 1:int(xe_ + s * 1.1)]
            flag = reg.size and reg.mean() > .14
        sm['beams'] = cnt; sm['flag'] = bool(flag)
    # ---- whole notes: a hollow head with no stem (a wide, flat enclosed hole)
    HO = (ndi.binary_fill_holes(L) & ~L) | (ndi.binary_fill_holes(L0) & ~L0)
    n2, l2, s2, c2 = cv2.connectedComponentsWithStats(HO.astype(np.uint8), 8)
    for i in range(1, n2):
        x, y, w, h, a = s2[i]
        cx, cy = x + w / 2, y + h / 2
        if DBG and h < s: print('whole?', k, x, y + y0, w, h, round(w / s, 2), round(h / s, 2), x > start)
        if not (s * .45 <= w <= s * 1.2 and h <= s * .85 and w >= .78 * h and x > start): continue
        if not (T - 3.2 * s <= cy <= B + 2.3 * s): continue
        if any(abs(nt['cx'] - cx) < s and abs(nt['cy'] - cy) < s * .8 for nt in notes): continue
        if any(abs(b - cx) < s for b in bars): continue
        if any(sm['x0'] - 1.3 * s <= cx <= sm['x1'] + 1.3 * s and sm['t'] - s <= cy <= sm['b'] + s for sm in stems): continue   # a hole between stems and a beam, or in a flag
        if cy > B + 1.2 * s or cy < T - 1.2 * s:   # outside the staff a whole note needs a ledger line
            rr = L[int(cy - s * .9):int(cy + s * .9)]
            if not any(rr[j, max(0, int(cx - s * 1.1)):int(cx + s * 1.1)].mean() > .9 for j in range(rr.shape[0])): continue
        # whole-note heads are wider than half-note heads: outer ink at least 1.2 spaces wide
        row = L[int(cy), max(0, int(cx - s)):int(cx + s)]
        if row.sum() < s * .5: continue
        notes.append(dict(cx=cx, cy=cy, filled=False, side=None, beams=0, flag=False, x0=cx, x1=cx, t=cy, b=cy, whole=True))
    # merge whole-note holes split by a line (two holes one above the other)
    notes.sort(key=lambda n: n['cx'])
    out = []
    for nt in notes:
        if nt.get('whole') and out and out[-1].get('whole') and abs(out[-1]['cx'] - nt['cx']) < s * .5:
            out[-1]['cy'] = (out[-1]['cy'] + nt['cy']) / 2; continue
        out.append(nt)
    notes = out
    first = min([nt['cx'] for nt in notes] + [st['x1']])
    ks = len(keysig) if keysig and all(k_ == 'sharp' for k_ in keysig) else -len(keysig) if keysig and all(k_ == 'flat' for k_ in keysig) else 0
    # time signature x range: digits after the key signature; we only skip them
    # ---- accidentals right before a note
    for nt in notes:
        nt['acc'] = None
        for i in range(1, nn):
            x, y, w, h, a = ss[i]
            if nt['cx'] - hw - 1.8 * s <= x and x + w <= nt['cx'] - hw + 2 and 1.6 * s <= h <= 3.4 * s and .4 * s <= w <= 1.3 * s \
               and y <= nt['cy'] <= y + h and x > first - 1:
                nt['acc'] = kind(ll[y:y + h, x:x + w] == i, s); break
    # ---- dots: a small round blob right of the head
    for nt in notes:
        r0 = nt['x1'] + 2 if nt.get('side') == 'up' else int(nt['cx'] + hw + 1)
        cyl = nt['cy']
        x_a, x_b = int(r0 + s * .1), int(r0 + s * 1.0)
        y_a, y_b = int(cyl - s * .75), int(cyl + s * .35)
        sub = ll[max(0, y_a):y_b, x_a:x_b]
        nt['dot'] = False
        for i in set(np.unique(sub)) - {0}:
            x, y, w, h, a = ss[i]
            if .18 * s <= w <= .6 * s and .18 * s <= h <= .6 * s and a >= .5 * w * h:
                nt['dot'] = True; break
    # ---- rests (whole/half: a block hanging from / sitting on a line; quarter: tall squiggle; eighth: a '7')
    rests = []
    for i in range(1, nn):
        x, y, w, h, a = ss[i]
        if x < start or x > st['x1']: continue
        cxr, cyr = x + w / 2, y + h / 2
        if any(nt.get('side') and ll[int((nt['t'] + nt['b']) / 2), int((nt['x0'] + nt['x1']) / 2)] == i for nt in notes): continue   # part of a note (its flag)
        if any(nt.get('flag') and nt['x0'] - 2 <= x <= nt['x1'] + s * 1.2 for nt in notes): continue
        if any(abs(nt['cx'] - cxr) < hw + 2 and (nt.get('t', nt['cy']) - s <= cyr <= nt.get('b', nt['cy']) + s) for nt in notes): continue
        if .9 * s <= w <= 1.6 * s and .3 * s <= h <= .8 * s and a > .8 * w * h and T <= cyr <= B:
            rests.append(dict(cx=cxr, q='bar' if y < T + s * 1.4 else 2))   # hanging under line 2 = a whole bar's rest; sitting on line 3 = half
        elif .6 * s <= w <= 1.3 * s and 2.2 * s <= h <= 3.3 * s and T - .5 * s <= y and y + h <= B + .5 * s and a < .5 * w * h:
            rests.append(dict(cx=cxr, q=1))
        elif .5 * s <= w <= 1.2 * s and 1.3 * s <= h <= 2.2 * s and T <= y and y + h <= B + .3 * s and a < .55 * w * h:
            rests.append(dict(cx=cxr, q=.5))
    # ---- assemble
    ev = []
    for nt in notes:
      for hx, hy in nt.get('heads', [(nt['cx'], nt['cy'])]):
        step = int(round((B - hy) / (s / 2)))                  # 0 = bottom line
        d = base + step; l = d % 7; o = d // 7
        if nt.get('whole'): q = 4
        elif not nt['filled']: q = 2
        else: q = 1
        if nt['filled']:
            if nt['beams'] >= 2: q = .25
            elif nt['beams'] == 1 or nt['flag']: q = .5
        if nt['dot']: q *= 1.5
        ev.append(dict(x=nt['cx'], l=l, o=o, q=q, acc=nt['acc'] if (hx, hy) == (nt['cx'], nt['cy']) else None, y=hy, chord=id(nt)))
    for r in rests: ev.append(dict(x=r['cx'], rest=True, q=r['q']))
    ev.sort(key=lambda e: e['x'])
    if dbg is not None:
        for e in ev:
            if e.get('rest'):
                cv2.putText(dbg, f"r{e['q']}", (int(e['x']) - 8, int(top - s * 1.5)), cv2.FONT_HERSHEY_SIMPLEX, .42, (200, 0, 200), 1); continue
            col = (0, 150, 0) if e['q'] < 2 else (200, 100, 0)
            cv2.circle(dbg, (int(e['x']), int(e['y'] + y0)), int(s * .75), col, 2)
            cv2.putText(dbg, f"{LET[e['l']]}{'#' if e['acc']=='sharp' else 'b' if e['acc']=='flat' else ''}{e['o']}", (int(e['x']) - 12, int(top - s * 2.2)), cv2.FONT_HERSHEY_SIMPLEX, .42, (0, 0, 220), 1)
            cv2.putText(dbg, f"{e['q']:g}", (int(e['x']) - 8, int(top - s * 1.3)), cv2.FONT_HERSHEY_SIMPLEX, .38, (120, 60, 0), 1)
        for b in bars: cv2.line(dbg, (int(b), int(top) - 6), (int(b), int(bot) + 6), (220, 0, 220), 2)
    return dict(ev=ev, bars=bars, ks=ks, s=s, bass=bass, top=top, start=start)

def kind(m, s):
    """sharp / flat / natural from the shape: count tall vertical strokes and how they overlap"""
    h, w = m.shape
    cols = [(x, m[:, x]) for x in range(w)]
    strokes = []
    for x, c in cols:
        r = np.where(c)[0]
        if len(r) and (r.max() - r.min()) >= h * .7 and c[r.min():r.max() + 1].mean() > .85:
            if strokes and x - strokes[-1][0] <= 1: strokes[-1] = (x, r.min(), r.max())
            else: strokes.append((x, r.min(), r.max()))
    if len(strokes) <= 1:
        # flat: one stroke at the left, a loop at the bottom
        return 'flat'
    a, b = strokes[0], strokes[-1]
    ov = (min(a[2], b[2]) - max(a[1], b[1])) / max(1, max(a[2], b[2]) - min(a[1], b[1]))
    return 'sharp' if ov > .7 else 'natural'

def read(path, debug=None):
    im = cv2.imread(path); g = cv2.cvtColor(im, cv2.COLOR_BGR2GRAY)
    dbg = im.copy() if debug else None
    S = staves(g); big = max([st['s'] for st in S] + [0])
    S = [st for st in S if st['s'] >= .75 * big]   # smaller staves = other pictures on the page (thumbnails)
    R0 = [read_staff(g, st, k) for k, st in enumerate(S)]
    # staves of one system (piano: close together) share where the music starts — a time signature missed on one staff is found on the other
    ms = [r['start'] for r in R0]
    for k in range(len(S) - 1):
        if S[k + 1]['ys'][0] - S[k]['ys'][-1] < 8 * S[k]['s']:
            ms[k] = ms[k + 1] = max(ms[k], ms[k + 1])
    R = [read_staff(g, st, k, dbg, ms[k]) for k, st in enumerate(S)]
    if debug: cv2.imwrite(debug, dbg)
    return R

def to_text(R):
    ks0 = next((r['ks'] for r in R if r['ks']), 0)
    out = []
    for r in R:
        ks = r['ks'] if r['ks'] else ks0   # every line repeats its key signature; fall back to the page's
        for e in r['ev']:
            if e.get('rest'):
                if out: out[-1][2] += (meter(R) if e['q'] == 'bar' else e['q'])
                continue
            a = 1 if e['acc'] == 'sharp' else -1 if e['acc'] == 'flat' else 0 if e['acc'] == 'natural' else \
                (1 if ks > 0 and e['l'] in SH[:ks] else -1 if ks < 0 and e['l'] in FL[:-ks] else 0)
            out.append([f"{LET[e['l']]}{'#' if a > 0 else 'b' if a < 0 else ''}{e['o']}", e['q'], 0])
    return ks0, ','.join(f"{p} {q:g}" + (f" r{r:g}" if r else '') for p, q, r in out)

if __name__ == '__main__':
    R = read(sys.argv[1], sys.argv[3] if len(sys.argv) > 3 else None)
    for k, r in enumerate(R):
        print(f"staff {k+1}: space {r['s']:.1f}, key {r['ks']}, bars {len(r['bars'])}:", ' '.join(('r' if e.get('rest') else LET[e['l']] + str(e['o'])) + f"/{e['q']:g}" for e in r['ev']))
    ks, txt = to_text(R); print('key', ks); print(txt)

def meter(R):
    """the most common sum of a full bar, in quarter notes"""
    from collections import Counter
    c = Counter()
    for r in R:
        xs = [r['start']] + sorted(r['bars'])
        for a_, b_ in zip(xs, xs[1:]):
            q = sum(e['q'] for e in r['ev'] if a_ < e['x'] < b_ and e['q'] != 'bar' and not (not e.get('rest') and e is not next(f for f in r['ev'] if f.get('chord') == e.get('chord'))))
            if q: c[round(q * 4) / 4] += 1
    return c.most_common(1)[0][0] if c else 4

def hand_text(staves_, bar=4):
    """one hand (a list of staff results) → songs.js-like text; chord heads joined with '+', rests folded into the note before
    (a rest at the very start is kept as 'R <length>')"""
    ks = next((r['ks'] for r in staves_ if r['ks']), 0)
    out = []
    for r in staves_:
        groups = []
        for e in r['ev']:
            if not e.get('rest') and groups and not groups[-1][0].get('rest') and groups[-1][0]['chord'] == e['chord']: groups[-1].append(e)
            else: groups.append([e])
        for gr in groups:
            e = gr[0]
            if e.get('rest'):
                q = bar if e['q'] == 'bar' else e['q']
                if out: out[-1][2] += q
                else: out.append(['R', q, 0])
                continue
            ps = []
            for h in sorted(gr, key=lambda h: (h['o'], h['l'])):
                a = 1 if h['acc'] == 'sharp' else -1 if h['acc'] == 'flat' else 0 if h['acc'] == 'natural' else \
                    (1 if ks > 0 and h['l'] in SH[:ks] else -1 if ks < 0 and h['l'] in FL[:-ks] else 0)
                ps.append(f"{LET[h['l']]}{'#' if a > 0 else 'b' if a < 0 else ''}{h['o']}")
            out.append(['+'.join(ps), e['q'], 0])
    return ','.join(f"{p} {q:g}" + (f" r{r:g}" if r else '') for p, q, r in out)

def to_piano(R):
    """staves in pairs: upper = right hand, lower = left hand"""
    b = meter(R)
    return hand_text(R[0::2], b), hand_text(R[1::2], b)
