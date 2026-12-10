# Piano sample set (10.12, Mali chose MuseScore)
1. Get "MS Basic.sf3" from the musescore/MuseScore repo (share/sound/, MIT): sparse git clone, `git checkout HEAD -- "share/sound/MS Basic.sf3"`.
2. `npm i spessasynth_core` next to render.mjs; fix the .sf3 path inside, then:
   `node render.mjs 36,39,...,96 0 85 9 OUTDIR` (21 notes, every 3 semitones C2–C7; velocity 85, held 9 s).
3. `python3 make_set.py OUTDIR piano-ms msb` → piano-ms.json (trim, loudness, smooth decay across the keyboard, 64k mono mp3) → copy to sounds/.
4. Check: scale.py (levels, 1 s jumps, cents, long notes) and render_cmp.py SONG SECS OUTDIR old,ms (offline render of a song page) — both need `python3 -m http.server 8766` from the repo root. Paths inside are from the 10.12 session (/home/claude/snd/...) — adjust.
