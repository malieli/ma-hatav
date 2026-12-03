# מה התו? — guide for a new working session

Note-reading game by Mali (מלי, no א). Talk to her in Hebrew, feminine form. Code comments and commits may be in Hebrew or English.

- Production: https://malieli.github.io/ma-hatav/  → `index.html`, `style.css`, `songs.js`, `game.js` (repo root)
- Beta: https://malieli.github.io/ma-hatav/beta/   → the same four files in `beta/`
- Hosting: GitHub Pages from `main` branch, root. A push is live within ~1 minute (hard refresh / new tab).

## The golden rule
Every change goes to the **beta first**. Only when Mali approves it ("תכניסי לגרסה הרגילה") does it move to production.
Production is never edited by hand: it is **generated from the beta** by `dev/build_main.py`.

## How to save (the full loop)
1. Clone: `git clone https://github.com/malieli/ma-hatav` (attach the repo with push access first).
2. Edit the beta files:
   - `beta/index.html` — the page: toolbar, menus, popups, start/end cards (HTML only).
   - `beta/style.css` — all the styling.
   - `beta/songs.js` — the melodies: `SONGS` list (title, composer, time signature, bpm, notes). Pure data.
   - `beta/game.js` — everything that runs (see "Code map").
   Then run `python3 dev/stamp.py beta` — it puts a fingerprint (`?v=…`) on each file link in index.html so browsers
   never mix an old JS with a new page (GitHub Pages lets browsers keep files ~10 min).
3. Check: `node --check beta/game.js`; open it in headless Chrome (Playwright) via a local server
   started from the repo root (e.g. `python3 -m http.server 8766`, then open `/beta/`) and look at screenshots
   on desktop and phone sizes (iPhone ~393×852).
4. Commit + push to `main`:
   `git add -A && git commit -m "בטא: <מה השתנה>" && git push`
5. Tell Mali what changed and send the beta link.
6. When she approves for production: `python3 dev/build_main.py` (from repo root) → rewrites the four root files and stamps them.
   Check it the same way (open `/`), then commit `ראשי: <מה>` and push.

Commit message prefixes used so far: `בטא:` for beta, `ראשי:` for production.

## What build_main.py does (beta → production)
- Paths: beta uses `../img/`, `../sounds/`, `../avatars/`, `../results/`, `../logo-note.png`; production uses them without `../`.
- localStorage keys: beta `ma-hatav-beta*`, production `ma-hatav*` (so the two versions keep separate progress).
- Hides beta-only features: speed choice, character option, debug buttons (all `.betaOnly`).
- Songs mode is in production, but only with the songs listed in `MAIN_SONGS` in build_main.py (now: מעוז צור, שיר השמחה). Add a song there when Mali approves it for production.
- Production instrument list = piano + xylophone only (marimba, vibraphone, celesta, harp stay beta-only until approved).
- Every replacement is asserted with an exact count. If the build fails with an AssertionError, the beta text it looks
  for was changed — update the matching line in build_main.py, don't skip it.
- If a new beta-only feature is added, add a line to build_main.py that hides it in production.

## Code map (beta/game.js, top to bottom)
- **setup** — canvas, colours (`P`, `NOTE_COL`), note names (`nm`), the treble clef shape (`CLEF`), levels: `NAT`/`ACC`/`ITEMS` (order notes open), `MAXL`.
- **audio** — piano built in, other instruments loaded from `sounds/*.json`; `play(midi)`.
- **state** — options `OPT`, progress `L` (level) and `S` (how well each note is known), saved in localStorage (`save()`/`restore()`); profile `PROF`; achievements.
- **hall of fame** — Supabase (loaded only when opened).
- **songs** — parses `SONGS` into notes (rests `r1`, beams, bar lines), the song reading view (`songLayout`, `drawSongSheet`: still page, yellow marker, stars `SV.stars`), `playSong` (blue marker while listening), the printable sheet (`sheetSVG`, `printSong`).
- **input** — on-screen piano keys and computer keyboard → `answer(pc)`.
- **loop** — `update(dt)` (notes moving, round flow, `endRound()`), `draw()` (staff, notes, character, effects), `requestAnimationFrame`.

## Files
- `img/note-*.webp` character sprites · `avatars/full1-6.webp`, `head1-6.webp` profile characters ·
  `results/res-sad|good|win.webp` end-of-round drawings (score 0–7 / 8–15 / 16–20)
- `sounds/*.json` instrument samples (piano loaded first; others lazy-loaded)
- `beta/saved/profile-1/` an older profile design Mali asked to keep aside
- `dev/` build script + Supabase SQL for the hall of fame (reference only)

## Hall of fame (Supabase)
- Project `ma-hatav`, table `hall_of_fame`, anonymous auth. Only the **publishable** key is in the code — that's fine and public by design.
- Never ask for, store or use the database password or the secret/service_role key.
- Beta is read-only for the hall of fame (`IS_BETA`); production writes.

## Key game state (in the JS)
`st` = menu/play/end · round = 20 notes (`roundLen()`) · no level-up unlock in the last 3 notes; the round always ends with a summary (`endRound()`) ·
profile `PROF` in localStorage · achievements `achList()` / `achCheck()`.

## Mali's preferences
- Buttons should not disappear (pause turns into play, etc.).
- Menus open as the same sheet with a dark veil, aligned left.
- She doesn't want it to look too childish.
- Ask her before guessing anything uncertain.

## Open ideas (not decided)
Progress bar for the 20 notes · decluttering the round summary · timed challenge mode · hall-of-fame invite after good rounds / weekly table ·
writing the copyright-free holiday melodies into the songs mode (list: https://claude.ai/artifact/DzrVd6gENAuk3dAMSikwib) ·
rhythm game later.
