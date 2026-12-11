# תו-לי + rediez.co.il — short guide for a new working session

Mali (מלי, no א) builds a note-reading game (תו-לי) and the sheet-music site rediez.co.il (רה דיאז – מדברים מוזיקה).
Talk to her in Hebrew, feminine form. Code comments and commits may be in Hebrew or English.

**Details live in `dev/NOTES.md`** (history, every decision, how each feature works). This file is kept short on purpose
(Mali 10.12). Before touching an area, search NOTES.md for it (headings: Song pages for Google + domain · Accessibility ·
Song pictures · Improvements list · PDF per song + holiday pages · Adding a new song · Piano pieces · Hall of fame ·
Open ideas). When you finish something: one line here only if every session must know it; the details go to NOTES.md.

## Where things are
- Repos (attach both with push access, clone next to each other in /home/claude):
  `malieli/ma-hatav` = game + all build scripts · `malieli/malieli.github.io` = the live site rediez.co.il (generated, don't hand-edit).
- Game: production https://rediez.co.il/ma-hatav/ (= malieli.github.io/ma-hatav/, repo root files) · beta …/ma-hatav/beta/ (`beta/`).
- Song pages: built from `beta/songs.js` (notes) + `dev/song_pages.json` (texts) by `dev/song_pages.py` → `beta/shirim/`;
  on the site: rediez.co.il/<id>. Piano pieces (two staves): `dev/pieces/<id>.json` + `dev/piano_sheet.js`.
- Docs Mali reads: improvements list + update log https://claude.ai/artifact/1eb2b845-4ff6-4954-adea-ed6d787fece9 ·
  songs / copyright list https://claude.ai/artifact/DzrVd6gENAuk3dAMSikwib · proposals https://claude.ai/artifact/d06ab740-84c7-4821-8892-2af895506472

## The golden rule
Every change goes to the **beta first**. Only when Mali approves it ("תכניסי לגרסה הרגילה") does it move to production.
Production and the site are never edited by hand: they are generated from the beta.

## Work loop (beta)
1. `git pull`; `git config core.hooksPath dev/hooks` (the push hook runs the tester on the pages that changed).
   If the log shows commits you don't know, tell Mali. One chat at a time works on these files.
2. Edit `beta/` (index.html · style.css · songs.js · game.js) and/or `dev/` scripts.
3. Rebuild: `python3 dev/song_pages.py && python3 dev/stamp.py beta` (+ `python3 dev/song_pdfs.py` when a sheet changed).
4. Check: `python3 dev/check_site.py beta --changed` (only touched pages; shared code → 5 sample pages) + look at
   screenshots (Playwright, local server from the repo root, 1280px and 393px). `node --check beta/game.js`.
5. `git add -A && git commit -m "בטא: …"` (+ the Co-Authored-By / Claude-Session lines) → `git -c push.negotiate=true push -q origin main`.
6. Tell Mali in 3–4 lines what changed + the beta link (https://malieli.github.io/ma-hatav/beta/shirim/<id>/ for a song page).

## Going to production (only after Mali approves)
1. `python3 dev/build_main.py` → lists the beta commits since the last build. **Show Mali this list in plain words — no exceptions.**
   Something she did NOT approve → put it behind a switch (`dev/features.json`, false) first.
2. New song approved → add its title to `MAIN_SONGS` in build_main.py.
3. `python3 dev/song_pdfs.py` → `python3 dev/build_main.py --approved` → `python3 dev/site_pages.py ../malieli.github.io` → `python3 dev/old_links.py ../malieli.github.io`
4. FULL tester: `python3 dev/check_site.py main` and `python3 dev/check_site.py site` (~4.5 min each run for all pages).
5. Commit `ראשי: …` in ma-hatav, commit in malieli.github.io, push BOTH.
6. Update the doc's 'יומן עדכונים' (today's row) and the 'בבטא עכשיו, מחכה לך' line; change statuses of rows that moved.

## Feature switches
Unapproved features sit behind a switch: JS `if(on('name')){…}`, HTML `data-feature="name"`, registered in `dev/features.json`
(false = hidden in production; site-only settings under "site"). The build refuses unknown / unused switches.
Per song in songs.js: `game:0` (not in the game), `site:0` (no page). build_main asserts every replacement — on an
AssertionError update the matching line in build_main.py, never skip it.

## How we work together (agreed with Mali)
- **Source first.** Never write a melody from memory — get real sheet music (Mali sends it, or show her the source first).
- **Copyright**: melody free only if folk/traditional or composer dead 70+ years (Israel, to end of that year); words the same.
- **Short messages**, one decision at a time; review music in chunks (e.g. 4 bars) with approve/fix cards.
- **Her phone is the real test** — after a big change, ask her to try it on her phone.
- Ask her before guessing anything uncertain (names especially).
- New idea from Mali → add a row to the improvements doc (status רעיון).

## Mali's taste
Quiet, grown-up design (not childish; no cards/bright colours that distract) · buttons never disappear (pause → play) ·
menus open as the same sheet with a dark veil, aligned left · songs: few sharps/flats, range C4–A5, three keys offered,
no rests, values as written (older songs stay doubled), full key names ("סול מז'ור").

## Never
- Store or ask for the Supabase database password or secret / service_role key (only the public publishable key is in the code).
- Delete googlefe6e88f11fa3be97.html in malieli.github.io (Search Console verification).
- Set IMSLP's disclaimer cookie yourself — ask Mali to download the PDF.

## Open right now (10.12)
- Hall of fame: Supabase paused the free project 10.12; Mali restored it. Keep-alive workflow reads the table twice a week (NOTES.md 'Hall of fame').
- Jump with the marker (tap a note; site.jump=true) is IN PRODUCTION + SITE 10.12 — NOTES.md 'Jump with the marker'.
- Next (Mali 10.12): split dev/song_pages.py — move the song pages' CSS/JS out of Python strings into real files (step 3 of the speed-up).
- Reading notes from a picture (OMR) is its own project in the PRIVATE repo malieli/readNote (data, tags, benchmark). The התווים שלי page was taken out of the beta 11.12 (Mali: a big project to go deep into first); its code is in readNote/web/.
- קריאת תווים guide (dev/learn.py → kriat-tavim.html, site rediez.co.il/קריאת-תווים/) is LIVE 11.12 — NOTES.md 'קריאת תווים'. Next from the old Re Diez site (stats in that section): קריאת קצב, מפתח פה, טיונר/מטרונום, תווים לחלילית, טאבים לגיטרה, תווים לפסנתר.
- More open ideas: NOTES.md → "Open ideas (not decided)" and the improvements doc.
