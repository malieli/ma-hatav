# Recorder sample set (12.12, Mali chose MuseScore's recorder over the expressive one and FluidR3)
1. "MS Basic.sf3" from musescore/MuseScore share/sound (MIT) — sparse clone, as in dev/piano/README.md.
2. `npm i spessasynth_core`; `node rec.mjs "<path>/MS Basic.sf3" 72,75,78,81,84,87,90,93,96,98 70 2.5 OUTDIR` (GM program 74, sounding C5–D7).
3. `python3 make_rec.py OUTDIR recorder-ms` → copy build/recorder-ms.json to sounds/ (paths inside are /home/claude/snd — adjust).
