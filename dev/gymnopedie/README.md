# Satie, Gymnopédie No. 1 — first two-staff piano piece (Mali 10.12)
- Source: first edition, Paris: Erik Satie [1888–95], IMSLP #965445 (PDF Mali downloaded; No. 1 = PDF pages 9–12, 78 bars, written out, no repeats).
- Typing aid: Mutopia gymnopedie_1.ly (public domain, from the Dover reprint of the original) = g1.ly. Checked bar by bar against the scan (10.12): notes, naturals, chords, ties, both endings — all match.
- lyparse.py: g1.ly → g1.json (voices top/middle/bottom, volta). gym_bars.json = 78 bars, {rh:[up,down], lh:[up,down]}; chord notes below middle C go to the bass staff (as in the original).
- piano.js: pianoSVG(bars,{per,W,ks,m,tempo,MG,sp}) — grand staff renderer (Bravura glyphs from game.js MG + mg2.json: fClef, restWhole, brace).
- render.js: `node render.js FROM TO PER W` → t.html (paths are from the 10.12 session in /home/claude/gym — adjust).
- STATUS 10.12: preview of bars 1–12 sent to Mali. Next: song page (listen with both hands + marker, phone 2 bars a line, print/PDF), then her review.
