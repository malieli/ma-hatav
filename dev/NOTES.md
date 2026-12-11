# תו-לי — detailed notes (history, decisions, how each feature works)

Moved here from CLAUDE.md on 10.12 (Mali: make the guide shorter, so every session starts faster). Nothing was dropped.
CLAUDE.md = the short guide. Open the matching section here only when the task touches it (search for its heading).


Note-reading game by Mali (מלי, no א). Talk to her in Hebrew, feminine form. Code comments and commits may be in Hebrew or English.

- Production: https://malieli.github.io/ma-hatav/  → `index.html`, `style.css`, `songs.js`, `game.js` (repo root)
- Beta: https://malieli.github.io/ma-hatav/beta/   → the same four files in `beta/`
- Hosting: GitHub Pages from `main` branch, root. A push is live within ~1 minute (hard refresh / new tab).

## The golden rule
Every change goes to the **beta first**. Only when Mali approves it ("תכניסי לגרסה הרגילה") does it move to production.
Production is never edited by hand: it is **generated from the beta** by `dev/build_main.py`.

## How to save (the full loop)
1. Clone: `git clone https://github.com/malieli/ma-hatav` (attach the repo with push access first). Then `git config core.hooksPath dev/hooks` — every push first runs the tester on the beta pages that changed (--changed + accessibility; Mali 9.12/10.12).
2. Edit the beta files:
   - `beta/index.html` — the page: toolbar, menus, popups, start/end cards (HTML only).
   - `beta/style.css` — all the styling.
   - `beta/songs.js` — the melodies: `SONGS` list (title, composer, time signature, bpm, notes). Pure data.
   - `beta/game.js` — everything that runs (see "Code map").
   Then run `python3 dev/stamp.py beta` — it puts a fingerprint (`?v=…`) on each file link in index.html so browsers
   never mix an old JS with a new page (GitHub Pages lets browsers keep files ~10 min).
3. Check: `python3 dev/check_site.py beta --changed` while working and before pushing (Mali 10.12: only the pages this work touched — the push hook runs it too; shared song-page code → a sample of 5 kinds of page, ~1 min; full run ~4.5 min), and the FULL `python3 dev/check_site.py beta` / `main` / `site` before every production build (TESTER, 9.12: every page at 1280px + 393px — JS errors, 404s, title/description/one h1, sideways scroll on the phone, sheet notes, listen/stop, key tabs, short/full switch, links inside the site; accessibility (axe-core WCAG 2.1 AA, dev/vendor/axe.min.js) runs EVERY time since 9.12 (Mali), `--no-a11y` skips it; after a production build: `main` and `site`; exit 1 = broken). Also `node --check beta/game.js`; open it in headless Chrome (Playwright) via a local server
   started from the repo root (e.g. `python3 -m http.server 8766`, then open `/beta/`) and look at screenshots
   on desktop and phone sizes (iPhone ~393×852).
4. Commit + push to `main`:
   `git add -A && git commit -m "בטא: <מה השתנה>" && git push`
5. Tell Mali what changed and send the beta link.
6. Going to production, in two steps:
   - `python3 dev/build_main.py` — builds nothing; it lists every beta commit since the last production build
     (and stops if the beta has uncommitted changes). Show Mali this list in plain words.
   - When she approves all of it: `python3 dev/build_main.py --approved` → rewrites the four root files and stamps them.
   If the list holds something she did NOT approve, put it behind a feature switch first (below), commit, and run again.
   Check it the same way (open `/`), then commit `ראשי: <מה>` and push.

Commit message prefixes used so far: `בטא:` for beta, `ראשי:` for production.

## What build_main.py does (beta → production)
- Paths: beta uses `../img/`, `../sounds/`, `../avatars/`, `../results/`, `../logo-note.png`; production uses them without `../`.
- localStorage keys: beta `ma-hatav-beta*`, production `ma-hatav*` (so the two versions keep separate progress).
- Hides beta-only features: speed choice, character option, debug buttons (all `.betaOnly`).
- Songs mode is in production, but only with the songs listed in `MAIN_SONGS` in build_main.py (now: מעוז צור, שיר השמחה, סביבון, חנוכה חנוכה, הנרות הללו, משנכנס אדר, אדון הסליחות, אין אדיר, ימי החנוכה, לכבוד החנוכה, הנה מה טוב, הבה נרימה, מי ימלל, יום הולדת שמח, אחי יעקב). Add a song there when Mali approves it for production.
- Production instrument list = piano + xylophone only (marimba, vibraphone, celesta, harp stay beta-only until approved).
- Every replacement is asserted with an exact count. If the build fails with an AssertionError, the beta text it looks
  for was changed — update the matching line in build_main.py, don't skip it.
- If a new beta-only feature is added, add a line to build_main.py that hides it in production.

## Feature switches (work on several things at once)
- Every new feature that isn't approved yet goes behind a switch, so it can sit in the beta without reaching production.
- In `beta/game.js`: `if(on('name')){...}`. On HTML elements (in index.html or built in JS): `data-feature="name"`.
- Register it in `dev/features.json` → `"features": {"name": false}`. The build turns `false` switches off in production
  (`FEAT`) and hides their elements. When Mali approves the feature, set it to `true` (or remove the switch from code + json).
- The build refuses to run if the code uses a switch that's missing from features.json, or features.json lists one the code no longer uses.
- Older beta-only pieces that predate switches: `.betaOnly` (test row, speed, character option), instruments list, `MAIN_SONGS`.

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

## Song pages for Google + domain (in progress, Dec 2026)
- `dev/song_pages.py` builds `beta/shirim/<id>/index.html` (+ `beta/shirim/index.html`, all songs) from `dev/song_pages.json` texts,
  drawing the sheet with the game's own `sheetSVG`. Pages: listen button (blue marker), print, colour/names checkboxes, game opens inside the page (`?song=id&embed=1`, switch `songlink`).
  Grouped by `holiday` on the list page. A bar may open with a rest (`n.rnext`); phones get 2 bars a line (`sheet2`).
  Approved 5.12: build_main copies them to `shirim/` (paths fixed), but they stay `noindex` until the domain is live.
  Open: final URLs. Old site list was rediez.co.il/תווים/ (ranked well) — keep that path; song URL form (/תווים/<song>/ or /<song>/) is Mali's call.
  Old site PDFs lived at /wp-content/uploads/<yyyy>/<mm>/<name>.pdf — keep them at those paths when the domain is live. Old archive: Desktop\רה דיאז on her PC.
  LEVELS (7.12, beta, switch `levels`): song_pages.py `level(v)` scores a song (different notes, sharps/flats, range, biggest leap, short/dotted notes, length) → מתחילים <13 ≤ בינוני <25 ≤ מתקדם. 8.12 (Mali, approved for the beta): sharps/flats = how many in the KEY SIGNATURE (KSMAP from songs.js) + each note outside the key; rhythm weighted more (any eighths, share of eighths, sixteenths count a lot); values as written on the page. No song is מתקדם yet (Mali: 'we have no advanced songs, maybe later') — an empty level gets no button and no page (site_pages skips it too); shown in the page's details line and on the list cards; list.js uses the same score for 'near in difficulty'.
  CLASSICAL (7.12, beta): holiday 'מוזיקה קלאסית' = its own section on the list page (heading without 'שירים ל', colour #b08d57): שיר השמחה, ברהמס + the 8 older beta pieces (pages only in the beta until Mali approves them — their notes predate the source-first rule, ask her to review). יונתן הקטן was tried and dropped (too childish, Mali).
  BEGINNERS PAGE (7.12, Mali chose it after looking at 8notes / flowkey / Musicnotes / Virtual Sheet Music; the level switch and the filter row were tried and dropped):
  song_pages.py writes beta/shirim/beginners.html = index(data,'מתחילים',…) — the same list with only מתחילים songs; the list links to it ("תווים למתחילים ←").
  On the site it is rediez.co.il/תווים-למתחילים (Mali, 7.12; /מתחילים redirects there) (site_pages listpage(), in the sitemap). build_main scans index.html + beginners.html for switches.
  LEVEL PAGES (7.12, beta): beginners.html / intermediate.html / advanced.html (LEVELS in song_pages.py) + a row of level buttons on the list and on each level page (marked + "כל השירים" back).
  Site addresses (Mali confirmed 8.12): /תווים-למתחילים, /תווים-ברמה-בינונית (/תווים-למתקדמים once a song is מתקדם) (LVL in site_pages.py, all in the sitemap).
  PRODUCTION PAGES = APPROVED SONGS ONLY: build_main runs `song_pages.py --main` (pages for MAIN_SONGS only → beta/shirim-main, git-ignored) and copies from there,
  so the beta can hold pages of songs Mali hasn't approved (e.g. the classical pieces) without breaking links on the site.
  Song lengths are in quarter notes everywhere (`bar` = bar length in quarters, also for 3/8 / 6/8); pickup() and the metronome read `bar`, import_song writes it.
  Mali's layout rule (7.12): a song with a pickup gets the pickup + 4 full bars on its first line, so line 2 starts at bar 5 (phone: pickup + 2). Lives in sheetSVG (`p0`, `fits`), so every song gets it; it falls back to pickup + 3 only when the note names wouldn't fit.
  Mali's arranging taste (Dec 2026): no rests, a tone up when it sits better (e.g. F→G major). 7.12: STOP halving the speed — new songs keep their written values (the older songs stay doubled).
  Lyrics section ("lines" in song_pages.json) only for free words; Kipnis' words (סביבון, חנוכה חנוכה) are protected. שנה טובה = Nardi's tune, protected.
  שושנת יעקב: her old sheet looks like Admon's 1926 tune (protected) — not added.
- Domain **rediez.co.il** (bought at starltd.net, DNS there: 4 A records 185.199.108-111.153 + www CNAME). Plan B agreed: user-site repo
  `malieli/malieli.github.io` = Re Diez home page; game at rediez.co.il/ma-hatav/. The custom domain was REMOVED again (DNS not live yet → all github.io links broke).
  When rediez.co.il shows a GitHub 404 instead of NXDOMAIN: re-add the custom domain in malieli.github.io Settings → Pages, then Enforce HTTPS.
  DONE 6.12: DNS live, custom domain re-added, Enforce HTTPS on — https://rediez.co.il works.
  SITE (6.12, Mali): short addresses, no folders — rediez.co.il/ = songs list + game card, rediez.co.il/<id> = song page (<id>.html in repo malieli.github.io).
  After every build_main: `python3 dev/site_pages.py ../malieli.github.io` (writes index.html, <id>.html, sitemap.xml, robots.txt, the old /תווים/ → / redirect,
  and turns ma-hatav/shirim/ into redirects), then commit + push BOTH repos. Pages are indexable now. The game stays at /ma-hatav/ for now.
  OLD ADDRESSES (6.12): the old WordPress site ran for years (backup: Desktop\רה דיאז\c295263_wp_rediez.sql, permalinks /%postname%/).
  `python3 dev/old_links.py ../malieli.github.io` (after site_pages) re-creates the 4 old song PDFs at their old /wp-content/uploads/… paths,
  printed from the new song pages (old חנוכה PDF had Kipnis' protected words — not re-published), and writes redirects for old page slugs in PAGES (empty: Mali to decide where old articles go, e.g. קריאת-תווים, פיתוח-שמיעה).
- LIGHTER SONG PAGES (6.12, beta): song_pages.py now writes the style + code shared by every song page to beta/shirim/song.css + song.js
  (each page passes its own data in `const PAGE={id,bpm,notes,kd,root,game,more}`; the build asserts every page's style/code is identical — keep page-specific values in PAGE),
  draws repeating music shapes once per page (`<use href="#gN">`, defs at the top of <body>), and keeps only the first key's music in the page:
  the other keys + guitar tab are in beta/shirim/sheets/<id>.html, fetched by `full()` the first time a key or tabs is chosen. מעוז צור 920KB→84KB.
  build_main copies song.js/css + sheets/ to shirim/; site_pages copies them to the site root (/song.js, /song.css, /sheets/, robots: Disallow /sheets/).
- Google Search Console (6.12): property https://rediez.co.il/ in mali.aroesti@gmail.com, verified by the file googlefe6e88f11fa3be97.html in malieli.github.io (never delete it); sitemap.xml submitted.
  First indexing request failed with "DNS error" (Google still had the old 'no such domain' cached) — request indexing again from 7.12. 7.12: home page indexed; Mali requested indexing for the 5 Hanukkah song pages (maoz-tzur, hanerot-halalu, yemei-hahanukkah, lichvod-hahanukkah, mi-yemalel). An old property http://rediez.co.il/ exists there too (old site).
- Contact (8.12, switch `contact` = true, IN PRODUCTION; footer redesigned 8.12: white band, links תווים לשירים · משחק קריאת תווים · צור קשר + "© רה דיאז – מדברים מוזיקה · כל הזכויות שמורות", same on song + list pages): song_pages.py contact() writes beta/shirim/contact.html (list-page frame + form) → Formspree https://formspree.io/f/xaejnjnl (Mali's account; messages to her e-mail; free plan ~50/month; honeypot _gotcha, display:none — an off-screen left:-9999px made the RTL page 10000px wide). Footer link 'צור קשר' on song pages + list pages. build_main copies it with the level pages; site_pages → rediez.co.il/צור-קשר.
- Measurement (8.12, Mali chose GoatCounter): her account code `mali` → dashboard https://mali.goatcounter.com. The script is added by build_main (game index.html, main version only — the beta is not counted) and by site_pages common() (every site page). No cookies → no consent banner.

## Accessibility (9.12, beta — Mali asked for it)
- `python3 dev/check_site.py beta --a11y` must stay clean (axe-core, WCAG 2.1 A+AA). Done: text contrast ≥4.5:1 (greys darkened a little, same look),
  speed button name follows its text, game buttons' names include their visible words, piano keys named (black keys too),
  one <h1> on the game page (pause / end titles are h2.ph), list + contact tops are a labelled <section>, song pages: a skip link
  "לדלג לתווים", the sheet = role=img described by the note-names list, key/version/instrument buttons say aria-pressed,
  prefers-reduced-motion → no smooth scrolling. After the review (9.12): Space no longer hijacks focused buttons/links/toggles (only starts the tune when focus is elsewhere); the in-page game is a role=dialog — focus moves to its close button, Escape closes, the page behind is inert, focus returns to 'לתרגל במשחק'; #sheet scroll-margin-top so the skip link doesn't hide line 1 under the header. Black piano keys keep their name from the open-notes code (longName / 'קליד שחור'). Tester also checks: Space on a toggle, the game window (open, focus, inner game loads, Escape), production list/level pages (until site_pages turns them into redirects). STATEMENT (9.12, beta): song_pages.py access() → beta/shirim/access.html → rediez.co.il/הצהרת-נגישות, footer link 'הצהרת נגישות' on every song/list page; coordinator מלי ארואסטי, mali.aroesti@gmail.com (Mali); IN PRODUCTION + SITE 9.12 (rediez.co.il/הצהרת-נגישות; the game's root files didn't change, so build_main's list will still show beta commits 51796e9 (song pictures — blocked by site.songimg), e3efabf, 35b1eb2, 32eddf3 — already live, skip them when showing Mali the next list); one date line at the end ('הצהרת הנגישות עודכנה בתאריך 09/12/2026', like kolzchut — Mali: keep it light) — change it when the site's accessibility changes.

## Song pictures (9.12, BETA ONLY — Mali: wait, she is choosing the picture, maybe one for all songs; features.json site.songimg=false keeps them out of production pages, build_main and site_pages)
- `python3 dev/song_images.py` (after song_pages.py; then song_pages.py once more): beta/shirim/img/<id>.png = the sheet with colours + names (Google Images; JSON-LD "image" + image sitemap) and <id>-share.jpg = 1200×630 card (logo, title, first line) → og:image + twitter:card. Only remakes songs whose title/sheet changed (img/made.json; --all for everything). build_main copies the approved songs' pictures to shirim/img, site_pages to /img (+ image:image entries in sitemap.xml).

## Improvements list (9.12, Mali asked for it)
Doc "תו-לי ורה דיאז – רשימת שיפורים": https://claude.ai/artifact/1eb2b845-4ff6-4954-adea-ed6d787fece9 — one table per area, status dropdown
(רעיון · מחכה להחלטה שלך · בעבודה · בבטא · נדחה לבינתיים). When Mali gives a new idea, add a row; when something moves, change its status.
UPDATE LOG (Mali 9.12): the same doc ends with '## יומן עדכונים' — a table תאריך · מה עלה, newest first, one row per day, in plain Hebrew. After EVERY production build add the day's items (or extend today's row), and refresh the 'בבטא עכשיו, מחכה לך' line under it.
New 9.12 (Mali): fullscreen button · +/− to make the notes bigger/smaller · special marks (crescendo, pizzicato, parts A/B).
IN PRODUCTION + SITE 9.12 (approved by Mali; switches `fullscreen`, `zoom` = true): song pages — 'מסך מלא' button + '− גודל +' at the end of the .cfg row. Full screen = body.fs: #stage (tools + key row + sheet + pbar) fills the window, white, edge to edge (Mali: 'not full enough' → no side margins, no card shadow), a 3.5s note 'ליציאה ממסך מלא: Esc' (touch: 'הכפתור בפינה'), tools NOT pinned (Mali 9.12: pinned, they ate the phone screen, esp. landscape) + a small round exit button fixed in the corner (#fsX); phone or landscape (max-height:500px): slim player + only size/exit in the settings row, on a computer it opens at the layout whose notes are closest to the normal page's size (ZD() with FS; not saved; Mali: 'too much'), real Fullscreen API where the browser has it (iPhone: window only); Esc / the button exits; opening the game exits it. Size = one ladder ZL in song.js: 8 bars (s8, W940), 6 bars (s6, W720), 5 (s5, W620), 4 (wide), 3 (s3, W430), 2 (narrow), 1 (s1, W230) — Mali 9.12: smaller ONLY when it brings more bars to a line (no just-narrower steps); computer opens on 4, phone on 2; saved in localStorage `rediez-zoom` (full screen keeps its own: `rediez-zoom-fs`, Mali 9.12: 4 bars full-screen on a computer is far too big); at the ends the button greys out; the middle 'גודל' turns into '↺ רגיל' (back to the device's normal size, forgets the saved one) when the size isn't the normal one (Mali 9.12). s8/s6/s5/s3/s1 (+ tabs) live in sheets/<id>-z.html (~0.4–0.7MB, ~30KB gzipped), loaded on the first zoom to them (mergeZ puts them into each .kv; full() re-merges). Proposals doc (SEO / e-mails / settings): https://claude.ai/artifact/d06ab740-84c7-4821-8892-2af895506472

## PDF per song + holiday pages (9.12, IN PRODUCTION + SITE — approved by Mali; switches `pdf`, `holpages` = true)
- PDF: `python3 dev/song_pdfs.py` (after song_pages.py; `--all` reprints everything) prints each beta song page (as it opens) to beta/shirim/pdf/<id>.pdf, A4, WITHOUT colours (Mali 9.12: dark notes + names, grey level label + logo; song_pdfs.py unticks #mono and adds a little CSS before printing);
  only changed pages are reprinted (pdf/made.json). Every PDF page has a small footer stamp (Mali 10.12): 'רה דיאז – מדברים מוזיקה · rediez.co.il' + 'עמוד N מתוך M' (Chrome footer_template in song_pdfs.py). Print-only brand line on top (.pbrand: logo, 'רה דיאז – מדברים מוזיקה', rediez.co.il/<id>); the intro paragraph is noprint.
  Button 'PDF' (download icon) next to הדפסה in .kact, download name '<title> – תווים.pdf'. Phone: .kact is its own row above the key tabs (with PDF the row overflowed).
  RUN `python3 dev/song_pdfs.py` BEFORE build_main (it asserts every approved song has a PDF) → build_main copies them to shirim/pdf → site_pages to /pdf/<id>.pdf (link rewritten). old_links.py now copies /pdf/<id>.pdf to the 4 old WordPress PDF addresses.
- Holiday pages: song_pages.py HOLS → beta/shirim/hag-<slug>.html (hanukkah, purim, pesach, shabbat, classical; rosh-hashana/sukkot once they have 2+ songs) = index(data,hol=…): h1 'תווים לשירי <חג>' / 'תווים למוזיקה קלאסית' (Mali 9.12),
  title + description name the first 3 songs, a row of the other holiday pages + 'כל השירים' instead of the level buttons; the list page's section headings link to them ('לכל שירי חנוכה ←', data-feature holpages).
  check_site checks them. build_main copies shirim-main/hag-*.html; site_pages HOL dict → addresses (Mali OK'd the form 9.12): rediez.co.il/תווים-לשירי-חנוכה (/תווים-לשירי-פורים, -פסח, -שבת-ושמחות …), classical /תווים-למוזיקה-קלאסית — in the sitemap; shirim/hag-*.html become redirects. LIVE 9.12: חנוכה, פורים, פסח, שבת ושמחות, מוזיקה קלאסית.

## Song status
The list doc (https://claude.ai/artifact/DzrVd6gENAuk3dAMSikwib) has, at the top, "מה כבר במשחק" and "הבאים בתור" — keep those two sections
up to date whenever a song is added or approved. Production songs = MAIN_SONGS in build_main.py; beta-only extras: 9 classical pieces.

## Adding a new song (checklist)
**Shortcut (7.12): `dev/import_song.py FILE --id ID --title "שם" [--holiday ..] [--composer ..] [--start G4] [--pickup 1] [--dry]`** —
reads MusicXML/ABC/MIDI (pip install music21) and does steps 3–5 by itself (key with fewest sharps/flats in C4–A5, values as written (--double to halve the speed), rests folded into the note before, cut at bar lines with a rest opening the next bar, bar check), appends to
beta/songs.js and puts a draft in song_pages.json with TODO texts. Steps 1–2 (source, copyright) and the texts stay with you.
Two INDEPENDENT switches per song in beta/songs.js (Mali, 7.12): `game:0` = not in the game's song list, `site:0` = no page on the site (default: both on).
New songs come in with `game:0` (page only) — remove it when she wants the song in the game. MAIN_SONGS in build_main = songs approved for production;
the switches only decide where an approved song shows.
It also offers 3 keys (`keys:[...]`, offer_keys: written key + two with ≤2 sharps/flats inside C4–A5, closest first).
MIDI loses the pickup (give --pickup in the file's beats) and the spelling — prefer MusicXML/ABC. Always run --dry first and look at it.
1. **Source**: Mali sends sheet music (or you find one and show her first). Never from memory.
2. **Copyright** (melody only matters for the game): folk/traditional, or composer dead 70+ years (Israel: life + 70, to end of that year).
   Check before writing; update the list doc https://claude.ai/artifact/DzrVd6gENAuk3dAMSikwib (מותר / אסור / לבדוק).
3. **Arrange** the way she likes: start on the note she asks for (transpose; pick the key with the fewest sharps/flats that fits C4–A5),
   no rests (values as written — no more doubling since 7.12) — BUT no note may cross a bar line (there are no ties):
   where a held note would cross, keep it to the end of the bar and put a short rest at the start of the next bar;
   a long note at the end of a phrase/song is cut to one bar. If the song is already quarters/halves (e.g. 3/4), don't double it.
   Run the bar-line check (sum of each bar = bar length; no note crosses) before building.
   METER CHANGES (8.12, אחד מי יודע): `mc:'11:3/4,12:2/4'` = from bar 11 in 3/4, from bar 12 in 2/4 (bars counted WITHOUT the pickup, as on tavim.net); game.js barMap()/onBar() place the bar lines, n.ts = new meter → sheetSVG draws it in the bar; song_pages passes PAGE.bs (bar starts) so the metronome stresses the right beat.
4. **beta/songs.js**: `{id, t, m, ks, bar, pk, c:'לחן … · <holiday>', bpm, n}` (+ optional `keys:['F','G']` = keys offered on the song page, first = the written key; switch `songkeys`, game takes `&key=G`; one canonical page per song, key only in `?key=`) (note `D5 1`, rest after a note `C5 1 r1`).
5. **dev/song_pages.json** (same id): title, description, h1, key, holiday (list page groups by it, calendar order = file order), intro, about;
   `lines` = the words, ONLY if the words are free too (poet dead 70+ years, prayer/Bible/piyut); `youtube` (+ `youtube_by`) = a video id.
   Find the video with a web search; prefer official/kids channels; tell Mali you couldn't listen to it and ask her to check the tune matches.
6. `python3 dev/song_pages.py && python3 dev/stamp.py beta`, screenshot the page (desktop + 393px phone), commit `בטא: …`, push.
7. Review with Mali (in chunks if unsure of the reading). When she approves for production: add the title to `MAIN_SONGS` in build_main.py, show the build list, build.

## Piano pieces — two staves (10.12, IN PRODUCTION + SITE 10.12 (approved by Mali; site only, game:0): Satie Gymnopédie No. 1, id gymnopedie-1, Hebrew name 'גימנופדי מס׳ 1' — Mali chose the spelling)
- songs.js `pno:1` = a piano piece: `n` = the melody only (right hand's upper voice, top note of chords; game, levels, list, mic follow use it).
  The two-staff data is dev/pieces/<id>.json (bars {rh:[up,down],lh:[up,down]}), drawn by dev/piano_sheet.js (node; Bravura glyphs from game.js MG + dev/pieces/mg2.json).
  song_pages.py piece(): wide = 4 bars a line (W520), phone = 2 (W330); PAGE.pn = every note of both hands [midi,start,len,vel] (ties merged), PAGE.mt = start of each melody note (marker), PAGE.notes = melody.
  LOOK (Mali 10.12, chose from a compare page A/B/C): style 'mid' = space 8.2, lines 1.1, room by note length, bar numbers at line starts, tempo over line 1 = 'Lent et douloureux — לאט ובעצב' (Mali 10.12: Satie's own words + Hebrew) — 'still the site's style, but more grown-up'. All notes black, no names, no colour/name toggles (Mali). Chord notes below middle C sit in the bass staff, as in Satie's original. Piano pages (<main class=pno>) hide tabs and metronome for now; the size buttons work (Mali 10.12: piano z8..z1 drawn by piano_sheet.js into sheets/<id>-z.html). LISTENING MARKER (Mali 10.12): walks every beat that sounds in either hand (piano_sheet.js draws an invisible rect.on per onset column, PAGE.oq = their times; mark() uses rect.on while listening, ONSET flag) — the mic follow still uses the melody heads (.nh). PRINT / PDF: its own layout .prt (6 bars a line, W800) shown only in print — Gymnopédie = 3 A4 pages (was 6; Mali: no wasted room).
- Source: first edition (IMSLP #965445, PDF Mali downloaded); typed from Mutopia's public-domain .ly, checked bar by bar against the scan (dev/gymnopedie/).
- MARKS (Mali 10.12): dev/pieces/<id>.json = {bars, marks}; marks live apart from the notes (see the top of dev/pieces/piece.py):
  {t:'dyn', at:[bar,beat], v:'pp'|'p'|'mp'|'mf'|'f'|'ff'} — drawn between the staves, ending just before beat 2; listening plays softer/louder from that bar (piece.py DYN);
  {t:'slur', from:[bar,beat], to:[bar,beat]} — an arc over the melody, above the stems, split across lines; drawn only (Mali: the player needn't do anything with it now).
  Bars count from 1, beats from 0 in quarters. Gymnopédie: dynamics + slurs from the first edition (= Mutopia's, checked against the scan). {t:'cresc'|'dim', from, to} — hairpins on one row above the line's highest stem, the slur rides above them; listening (piano pieces) schedules ~3 s ahead with a pump timer, not all notes at once (phones broke up, Mali 10.12); it swells / fades along them (piece.py swell, HAIR=.12; DYN kept gentle .88–1.18 — a wide range made the piano muffled, since the engine darkens soft notes; Mali 10.12). SWITCH 'סימני ביצוע' (Mali 10.12; .pmk chip, only on piano pages): all marks carry class mk, off = .sheet.nomarks hides them AND listening uses each note's plain loudness (5th item of PAGE.pn); remembered in localStorage rediez-marks.
- TESTER: check_site presses Space on the 'סימני ביצוע' toggle (#marks) on piano pages (main.pno has no colour toggle).
- LEVEL: level() adds 12 for a piano piece (PNO_T = titles with pno:1) — two staves at once; Gymnopédie = מתקדם (Mali 10.12). Beams are not supported yet (Mali's own 'Invention' needs them — her next piano piece idea).

## Hall of fame (Supabase)
- Project `ma-hatav`, table `hall_of_fame`, anonymous auth. Only the **publishable** key is in the code — that's fine and public by design.
- Never ask for, store or use the database password or the secret/service_role key.
- Beta is read-only for the hall of fame (`IS_BETA`); production writes.
- 10.12: the free project got paused (no activity ~a week) → table didn't load; Mali restored it (Active). Keep-alive: `.github/workflows/supabase-keepalive.yml` reads 1 row Mon+Thu (publishable key, read-only); a failed read fails the run → GitHub e-mails Mali. Manual run: Actions tab → Supabase keep-alive → Run workflow.

## Key game state (in the JS)
`st` = menu/play/end · round = 20 notes (`roundLen()`) · no level-up unlock in the last 3 notes; the round always ends with a summary (`endRound()`) ·
profile `PROF` in localStorage · achievements `achList()` / `achCheck()`.

## How we work together (agreed with Mali)
- **Source first.** Before writing a melody, get real sheet music (ask Mali, or find a source and show it to her first). Never write a song from memory.
- **Short messages.** 3–4 lines: what changed, the link, what's waiting for her decision. Technical detail only when she asks.
- **One decision at a time.** Close each open question before opening the next; if several pile up, keep them in one short list.
- **Review in chunks** (e.g. 4 bars) with an approve / fix card, as with מעוז צור.
- **Her phone is the real test.** Headless Chrome can't check iPhone printing or touch feel — after a big change, ask her to try it on her phone.
- **One chat at a time** works on the game's files. Before starting, `git pull`; if the log shows commits you don't know about, tell her.
- **Show the build list** (`build_main.py` without `--approved`) before every production build — no exceptions.

## Mali's preferences
- Buttons should not disappear (pause turns into play, etc.).
- Menus open as the same sheet with a dark veil, aligned left.
- She doesn't want it to look too childish.
- Ask her before guessing anything uncertain.

## Open ideas (not decided)
NEXT (Mali, 6.12) — song pages, in this order, one at a time in the beta:
  IN BETA 6.12 (switches `related`, `speed` = false): 1 + 2 done — song_pages.py `more_songs()` (next song in list order, up to 3 of the same holiday, 2 others seeded by id; side column ≥1260px, end of page below) and a speed chip (.7 / 1 / 1.3, localStorage `rediez-speed`, changing it while playing goes on from the same note). site_pages.py rewrites ../<id>/ → /<id>.
  6.12 (Mali): the side list is chosen ONLINE per visitor from one shared file beta/shirim/list.js (built by song_pages.py: [id,title,holiday,colour,difficulty]; seen songs in localStorage `rediez-seen`; next = next unseen in list order, same holiday shuffled new-first, others from other holidays new-first + near difficulty). The static links in each page stay for Google / no-JS. build_main copies list.js → shirim/, site_pages → /list.js. Quiet text-list design, right side (Mali). Headings: "השיר הבא", "שירים נוספים ל<חג>", "שירים נוספים".
  6.12: "השירים שלי" (Mali: so a visitor can easily go back to songs he played, also on the next visit) — list.js keeps localStorage `rediez-mine` {id:{t:seconds on screen,l:listened,p:played with mic,at}}; a song counts at listen / mic / 45s on screen. Shown as a row of pills on the list page (#mine, above the holiday chips, last played first) and at the end of the side list (up to 4). Both behind switch `related`; build_main also hides off switches on shirim/index.html.
  1. Other songs in the empty side space (desktop: "השיר הבא" + a few more — same holiday first, then random; phone: at the end of the page). Also helps Google (links between pages).
  2. Speed choice for listening: 3 buttons איטי · רגיל · מהיר (not a slider).
  IN BETA 7.12 (switch `metro` = false): 3 — toggle "מטרונום" next to the speed (localStorage `rediez-metro`): one bar count-in (a pickup — PAGE.pk, quarter notes — plays inside it), then a click on every beat (x/4 quarters, 6/8 dotted quarters, high click on bar starts), scheduled with the notes in listen(), so speed/pause/stop follow; switching mid-tune goes on from the same note. Listening only — not with the mic follow.
  3. Metronome while listening (one bar count-in); while following with the mic the clicks reach the mic — test, suggest headphones.
  IN PRODUCTION 8.12 (approved by Mali): levels (new formula) + level pages on the site.
  DONE 8.12: site statistics (GoatCounter).
  IN PRODUCTION 8.12 (switch `season` = true, approved): the coming holiday first on the list page — inline script after the cards in song_pages.py index():
    today's Hebrew date from Intl ('en-u-ca-hebrew'), END table by holiday name (data-hol on sections + chips; add a name there when a new holiday gets songs),
    each holiday first until 3 days after it ends (Mali: still in the holiday mood), then the next one with songs; the holidays keep their round-the-year order behind it (Mali), other groups stay last (Hanukkah = 8 days from 25 Kislev). HTML keeps the calendar order for Google. `?date=YYYY-MM-DD` shows the list as on that day (for checking). Tested 2026-2028.
  8.12 ט"ו בשבט: no free songs worth adding (עץ הרימון: only part 1 is folk, part 2 = Admon; classical 'tree' pieces — Mali: not related). Dropped for now.
  8.12 ACUM (Mali): wait for traffic before a license. Small-site license T65: ≤100k visits/month, ≤19,200 ₪ revenue; streaming from 40 ₪/month + texts/notes from 32 ₪/month (+VAT); Israeli works only; no printing, no downloads, no derivative works. Look again around Purim (GoatCounter + Search Console queries for protected songs).
  DONE 8.12: חג פורים page (source: tavim.net sheet Mali sent; zemereshet id 230 → new "zemereshet" field in song_pages.json = link under 'על השיר'). No YouTube yet (Mali may send one).
  8.12 Mali's own piece "Invention" (piano, Desktop\רה דיאז\…\תווים להורדה\images\Invention.Piano_.pdf) — Mali: needs two hands, not now.
  NEXT (Mali, for the next chat): tidy the song-page buttons · Pesach songs (מה נשתנה, אחד מי יודע, חד גדיא ספרדי, דיינו — sources first) · הבה נגילה / התקווה later · song pages on the site still show the 'תו-לי' header while the home page shows 'רה דיאז' — make it one.
  8.12 LIST PAGE tries (all dropped, Mali: 'we're not getting there, later'): compact rows with the game card beside the title; quieter white cards like the external-links buttons (too small); mockups A index rows / B staff preview on cards / C coloured holiday bands. Mali's notes: no game card on the list (the header already links to the game), the current cards feel a bit childish, she likes the external-links buttons at the bottom of song pages, take inspiration from the song page; the dots are cute, she isn't against them. Beta reverted to the live design (header רה דיאז kept).
  10.12 (Mali): e-mail = BOTH, mainly saving progress across devices, + opt-in updates. Plan shown to her (waiting for her go-ahead, she left 18:16): in the game's gear popup a 'החשבון שלי' section — e-mail → 6-digit code (not a link: on phones it opens another browser) via Supabase: anon user → auth.updateUser({email}) + verifyOtp(type 'email_change'); other device 'כבר יש לי חשבון' → signInWithOtp(shouldCreateUser:false) + verifyOtp('email'); progress (PROF) synced to a new table (user_id, data jsonb, updates bool, RLS own row), merge = max per stat; unticked 'עדכונים על שירים חדשים' box; later the same gear on song pages. Supabase changes (table + Hebrew code e-mail template with {{ .Token }}) to be done in her built-in browser with her OK; Resend (resend.com, 3,000/month free) + DNS at starltd.net only before production; update the privacy policy.
  TODO (Mali, 8.12 evening, to think about — not decided): an option to add an e-mail (her words; what for — e.g. updates / saving progress — still open, ask her) · general settings ("הגדרות כלליות" — where and what, ask her).
  FAR FUTURE (Mali, 8.12): anyone can upload their own sheet music into the system · even further: managing students (teacher accounts).
  TODO (Mali, 8.12): the songs list pages (rediez.co.il home, level pages) "don't look good" — redo their layout. From her desktop screenshot: the top part (title, game card, level row, השירים שלי, holiday chips) sits in a narrow right column while the cards use the full width, leaving the left half empty up top.
  PESACH (8.12): copyright checked — דיינו, אחד מי יודע, חד גדיא (Sephardic) = folk; מה נשתנה = Ephraim Abileah 1936 (d. 1953 → free since 2024). IN PRODUCTION 8.12: אחד מי יודע (source tavim.net sheet Mali sent, zemereshet 410, verses 1–2 as on the sheet, game:0; Mali agreed to keep the 3/4 bars). IN PRODUCTION 8.12: דיינו (zemereshet 3766, sheet from שירי עמי 1938 that Mali sent; C major, per:2, both endings written out, verse once; Mali removed the eighths at the end of refrain bars 5–6 → dotted quarters; she said 'that's it'). IN BETA 8.12: מה נשתנה (sheet from tavimlekulam.co.il Mali sent, zemereshet 402 = Abileah's tune; A minor, keys C / Bb- / D, both parts written out with their endings, rests folded; Mali: 'the version is fine'). חד גדיא: zemereshet 4526 is the Ashkenazi tune by Yitzhak Pirozhnikov (death year not found → copyright unclear) — not the Sephardic one Mali meant; still need a source for the Sephardic tune. TODO: add the four to the list doc.
  NEXT (Mali, 8.12): האביב + בוקר (two of the older classical pieces, no checked source, only the first phrase, moved to C) — find the original on IMSLP, show Mali, rewrite with the continuation; she asks whether to halve האביב's speed (it has sixteenths).
  IN PRODUCTION 9.12: הבה נגילה (sheet from tavimlekulam.co.il, zemereshet 1271; words by Idelsohn per Zemereshet (Nathanson's daughter claims them, he d. 1981 — Mali chose to show them); YouTube PPlDAJgAQsQ (no performer named); 16-16-8 groups → two eighths (Mali), dotted-eighth+16th kept; first מתקדם song → /תווים-למתקדמים is live). sheetSVG: a bar's first note with ♯/♭ gets AW room after the bar line; a dotted note followed by ♯/♭ gets DA=8px fixed (Mali: the dot was hidden).
  9.12 BREATH MARK + LINK (IN PRODUCTION 9.12, with לאליזה): a note followed by ' /' in songs.js (e.g. `E4 .5 /`) gets a breath mark (comma above the staff; song pages, and since 9.12 also the game's song view). song_pages.json "link":{"url","text"} = any other interesting page under 'על השיר' (next to zemereshet). לאליזה: one breath after the C5 of bar 4, before E4 (Mali), link = IPO teaching PDF, YouTube 2fcX2dWmR6g (Marnie Laird, Brooklyn Classical — Mali to check).
  9.12 LINKS FOR ALL SONGS (IN PRODUCTION 9.12): every song page now has a zemereshet id or a link (English Wikipedia for the classical pieces + יום הולדת שמח). Unsure: הנה מה טוב → zemereshet 2775 ('לחן עממי 1') — Mali to check it's our tune. Zemereshet credits הנרות הללו (our tune, id 1930) to Avraham Zvi Davidovitch (1877–1942, free) — page fixed to credit him (IN PRODUCTION 9.12). Wikipedia: Minuet in G is by Christian Petzold, not Bach.
  9.12 MINUET IN G (IN PRODUCTION 9.12, with repeats, מתקדם): full 32 bars (both parts once, no repeats, grace notes/ornaments left out) from Mutopia's LilyPond of the Bach-Gesellschaft edition (anna-magdalena-04.ly); the old first 8 bars matched. Composer = Christian Petzold (c field + texts). ks:1, keys G/F (B5 in bar 17 is above A5; F major fits C4–A5). Waiting for Mali's review.
  9.12 PART BREAK (IN PRODUCTION 9.12): a note followed by ' ||' in songs.js (e.g. `G4 3 ||`) ends a part: thin double bar line, the next part starts a new line (song pages + the game's song view). Used in the minuet after bar 16. Next ideas Mali liked (9.12, in this order): repeat signs + 1st/2nd endings (display once, play/follow/game expand them), then piano (two staves; bass from the free original editions for classical pieces, our own simple accompaniment/chord names for songs — never copy a modern arrangement).
  9.12 REPEATS (IN PRODUCTION 9.12): songs.js tokens after a note: `|:` repeat starts at its bar, `:|` repeat back after it, `[1`/`[2` the note opens the 1st/2nd ending (2nd ending covers as many bars as the 1st). game.js builds s.seq (play order); sheetSVG draws repeat signs + ending brackets; song pages play/mark/follow in seq order (PAGE.seq, NOTES expanded, mark() maps through SEQ); the game plays `playable(s)` = repeats written out (no signs in the game canvas). Minuet: both parts repeated (252 notes played). Endings tested on a throwaway song only. Mali 9.12: beginner (מתחילים) songs stay written out — no repeat signs there; repeats only in harder pieces.
  9.12 מעוז צור with repeats (IN PRODUCTION 9.12): |: A :| (bars 1-4), B (5-8), |: 9-11 [1 bar 12 :| [2 bar 13 — 13 bars shown, 77 played (same as before). LEVEL (song_pages level()): + reps*1.5, +2 if 1st/2nd endings, length counted as PLAYED notes (/40) + extra max(0,played-120)/40 for long pieces → מעוז צור 17.7→22.7 (still בינוני), minuet 24.4→33.9 (now מתקדם) — Mali OK ('it's long'). Mali: no need to convert older songs.
  9.12 בוקר (IN PRODUCTION 9.12): first 8 bars of Grieg's own piano arrangement (mfiles PDF Mali sent; melody only, grace notes left out, E major → C major, rests folded). Mali: 'complex, maybe take a part'. Mali OK'd the notes; breath mark after the C of bar 4 (9.12). Then (Mali, YouTube -rh8gMvzPw0 = a nice performance) bars 9–16 added from the same PDF (G# major part → E major in our C version, with G#/F#); the original plays bars 9–12 an octave higher, but that would reach B5/C6 (above A5) — both halves written in the middle octave; breath marks after bars 8 and 12. sheetSVG fits(): a sixteenth with ♯/♭ needs 28px for its name (bars 10/14 get a line each; also touched other keys of happy-birthday / hava-nagila). SHORT + FULL VERSION (IN PRODUCTION 9.12, switch `versions` = true; בוקר in MAIN_SONGS): songs.js `sh:8` = the short version is the first 8 bars (pickup not counted); game.js shorten(s) (only for songs without repeats), game takes `&v=short`. song_pages: vars = short versions of every key first, then the full ones; a var's id (kv data-k, KD key) = key + '~s' for short; segmented switch "גרסה קצרה · גרסה מלאה" (.vtabs in .vwrap) at the start of the view row .cfg (Mali: not where the keys are; own centred row on phones); in the full version a thin double line (n.sec, set by shCut) marks where the short one ends (Mali); switching to the full version turns colours + note names OFF (the short one turns them back on) — Mali 9.12; ANY ADVANCED (מתקדם) version opens with colours + names off (song_pages ADV/PAGE.lv; the level label follows the version; now הבה נגילה, מינואט, בוקר) — Mali 9.12; with note names off (any song) the lines sit closer (.sheet.nonames .nt .sys negative margin, wide -4.2% / narrow -6.6%); page opens on the short one, ?v=full opens the full one; level/list use the short one. Mali has more thoughts on it (ask). If an approved (MAIN) song gets sh while the switch is off, its production page would open on the short version with no tabs — turn the switch on first. YouTube for בוקר: -rh8gMvzPw0 (Mali sent it). 6/8 (and 3/8, 9/8, 12/8) eighths are now beamed in threes (game.js beam groups, U=1.5).
  9.12 LARGO (IN PRODUCTION 10.12, game:0): Dvořák Symphony 9 'From the New World' II, id largo-new-world, from the Šourek 1955 full score Mali downloaded from IMSLP (IMSLP547268). Transposed to C (original D♭; English horn is in F, clarinet in B♭ — read by scale degree). Short = sh:12 = English horn theme bars 7–18. Full (28 bars, מתקדם) = + clarinet echo 19–21 (breath after the long C) + 1st violins 27–35 (bar 26 skipped: only a tied note; bar 34 is 2/4 → mc:'23:2/4,24:4/4') + English horn 36–39. Bars 21–25 (chords/flute arpeggio) and the middle section (bar 46 triplets, bar 54 oboe/clarinet split) left out — Mali agreed. YouTube sneOSpGauXk (Mali chose; Symphony Orchestra of India, Charles Dutoit — credit 'התזמורת הסימפונית של הודו בניצוח שארל דיטואה', her spelling). Mali reviewed bars 1–4 + echo; violins 16–24 and the return were sent for review. English name: Mali 10.12 — fine as it is now (in brackets). IN PRODUCTION + SITE 10.12 (approved by Mali; site only, game:0 — Mali: fine, it's something a bit different).
  10.12 NEW PIANO (IN PRODUCTION + SITE 10.12, switch piano2 + site.piano2 = true): Mali chose MuseScore's MS Basic piano (MIT; credit on the terms page). sounds/piano-ms.json = {m,d}: 21 mono 64k mp3 samples every 3 semitones C2–C7, rendered with spessasynth_core from 'MS Basic.sf3' (musescore/MuseScore share/sound), trimmed, loudness-matched at the start and decay bent to a smooth trend across the keyboard (scripts + how-to in dev/piano/). sounds/piano-sal.json (Salamander, CC-BY) kept for comparison only (?piano=sal in the beta). Engine = makePiano() between //PIANO — and //PIANO-END in game.js (song_pages copies it): nearest sample repitched, lowpass by velocity, damper release, room echo (convolver, send .7), level .6, hush() on stop; song pages add gentle stress on bar starts / long notes; fallback to the old piano if the set fails to load. A reviewer agent measured it (no clicks, ±3 cents in the game range, even level).
  10.12 TERMS + PRIVACY (IN PRODUCTION + SITE 10.12, switch legal = true): song_pages.py legal() → shirim/terms.html, privacy.html → rediez.co.il/תקנון, /מדיניות-פרטיות; footer links 'תקנון' · 'פרטיות'. Texts = Mali's (ChatGPT-edited) versions; privacy page names NO services (Mali: no GitHub/GoatCounter/Formspree/Supabase names).
  10.12 FERMATA (IN PRODUCTION 10.12): a note followed by ' ^' in songs.js gets a fermata (arc + dot above; song pages + the game's song view); listening holds it +½ its length (max 2 beats), the metronome waits for it, the mic follow doesn't learn tempo from it. midis() adds a 3rd item 1. Used in the Largo, bar 15 (the long C after the clarinet echo) — Mali asked.
  9.12 (Mali): intermediate (בינוני) songs open with note names but NO colours (features.json site.midmono=false → beta only; song_pages MIDMONO/NOCOL, PAGE.mm). Intro sentence 'ומתחת לכל תו מופיע השם שלו' removed from every בינוני/מתקדם song (kept for מתחילים).
  9.12 PHONE NO-NAMES LAYOUT (beta, Mali: 'normal size on the phone should be 2 bars here'): sheetSVG(...,nn=true) skips fits() (lines keep `per` bars); song_pages adds sheet2n → when it differs from sheet2 the kv holds <div class="narrow nt wn"> (names on) + <div class="narrow nt xn"> (names off), CSS picks by .sheet.nonames (also in zoom step 'narrow'). Class names wn/xn — NOT nn (nn = the note-name text class!). 9 pages have it (e.g. largo full, hava-nagila).
  9.12 sheetSVG: a time signature inside a line keeps its full width (FX in k; fits() subtracts TSW) — was squeezed into the next note when a line was tight (touches אחד מי יודע, בוקר).
  9.12 IDEAS (in the improvements doc): better sound (Mali liked MuseScore's sound) · Satie Gymnopédie No. 1 as the first two-staff piano piece (musescore.com/classicman/satie-gymnopedie-no-1, YouTube wnacdOIoTBQ; check against IMSLP) · new classical list offered 9.12 (Dvořák Largo done first; others: Gymnopédie, Ave Maria, Träumerei, Moldau, Blue Danube, Swan Lake, Mozart 40, Habanera, La donna è mobile, Sugar Plum, William Tell, Rondo alla Turca, Hungarian Dance 5, Boccherini Minuet, Pomp and Circumstance).
  ACCESS (9.12): Mali allowed imslp.org in the environment's network settings; IMSLP downloads need its disclaimer accepted in a browser — ask Mali to download the PDF (don't set the cookie yourself). mutopia / 8notes / cpdl still blocked.
  NEXT: classical pieces in the beta (לאליזה first?) — Mali asked about them 8.12; check each against IMSLP.
  TODO (Mali, 7.12): the game's song list is getting long — Mali is thinking how it should look (e.g. grouped / by level / a search).
  TODO (Mali, 7.12): tidy the song-page controls — the toggles are split over two rows (מטרונום/צבעים on one, שמות התווים/טאבים below) and the row looks scattered; group them (key · speed · metronome | colours · names · tabs) so it reads as one tidy panel, also on the phone.
  8.12 sheetSVG: a line whose bars don't leave room for every note name gets fewer bars (greedy, down to 1) — other songs unchanged.
  4. Tabs in a guitar-friendly key (G/D/C/A/E, open strings): when tabs are on, pick/offer the key that sits best in first position — Mali to choose: switch automatically, or a marked "🎸 נוח לגיטרה" key option.
  Also open: old articles (קריאת תווים etc.) — Mali thinking · measurement — Mali: "nobody comes yet", later.
IN PRODUCTION 5.12 (approved by Mali; switch `mic` = true, still to test on her iPhone + with a sax/clarinet): listening mode stage 1 — toolbar mic button, YIN pitch detection in game.js (`MIC`, `micTick`, `heard` → `answer(p,undefined,true)`), no timer + one note at a time while listening, the game's own sounds make the mic deaf ~1.2s (`MIC.deaf`), mic turns off when leaving the tab. Transposing instruments (gear menu, `OPT.tr` = semitones sound→written: C 0, B♭ 2, E♭ 9, F 7); `snd()` plays the game's reminder notes at the instrument's sounding pitch. Mali tested recorder (חלילית): works well. Tested with a fake mic in headless Chrome. Original plan: listening mode — the game hears the player through the mic (Web Audio pitch detection, e.g. YIN / the `pitchy` library, all on the device), one note at a time; stage 1 = "waits for you" (shows a note, waits until it is played, says right/wrong), behind a switch in the beta. Count the note name, not the octave (piano octave errors). Stage 2 rhythm, chords not planned. Test on her iPhone (mic permission).
IN PRODUCTION 6.12 (approved by Mali; switch `follow` = true): songs mode + mic = follows the player (`followHeard`): right note → marker moves (page turns by itself), the next-but-one note → catches up (skipped note left unmarked), any other note → only flashed, no star lost, no sounds. Repeated notes: any quiet tick or a gap inside the 46ms window re-arms (tonguing). Tested with a fake mic on אין אדיר.
  The listening code is ONE self-contained block in beta/game.js: `makeEar(o)` between `//EAR —` and `//EAR-END` (the game uses it as `MIC`). dev/song_pages.py copies that block into every song page.
  Song pages (switch `follow`): button "לנגן על כלי – הסמן עוקב" follows the player right on the page's own sheet (yellow marker, scrolls by itself, wrong note = marker flashes red and waits, up to two notes ahead = catches up; learns the player's tempo and moves on through legato repeated notes by their length; after 2 notes that don't fit it looks for the last 4 notes heard as a run in the song, nearest first, and jumps there — reading only, the game stays strict; keeps the played line near the top so the next line shows); instrument choice בדו/בסי♭/במי♭/בפה saved in localStorage `rediez-tr`. Mali preferred following on the sheet over sending the player into the game (6.12).
  FIXED 6.12 (beta + production): מעוז צור bars 14-16 + 18-20 now follow her old Re Diez sheet (Desktop\רה דיאז\כתבות_רה_דיאז\תווים להורדה\images\מעוז-צור-תווים.pdf), with 1st ending (A Bb C in F) and 2nd ending (A G F). Mali pointed at bars 12-13 of that sheet.
  Reading follow (page only; the game stays strict): after 2 notes that don't fit, it looks for the last 4 notes heard as a run in the song (nearest first, going back counts double) and jumps there; the line being played stays near the top so the next line shows. Tested on her real Android recording of מעוז צור (G major): followed all 77 notes. The ear ignores bunched timer ticks (needs 20ms of new sound) and wants ~90ms of steady pitch in audio time.
IN PRODUCTION 6.12 (approved; switch `tabs` = true, song pages only): checkbox "טאבים לגיטרה" shows guitar tab under the music — `sheetSVG(s,per,W,tab=true)` adds a 6-line TAB staff; fret per note = written pitch −12 (guitar sounds an octave lower), lowest fret on any string (first position); a note below the low E is raised an octave (Mali, 6.12). build_main now also counts switches used in beta/shirim pages.
IN PRODUCTION 6.12 (song pages, no switch — part of listening; Space works even when a toggle has the focus): space bar = pause / go on (starts the tune when nothing plays); while playing a floating bar at the bottom: הפסקה/המשך + עצירה. Pause = AudioContext.suspend(); the marker follows AudioContext time (rAF `tick`), so it pauses too.
IN BETA 8.12 (Mali: "not 100%, but much better"): song-page controls redone — light player bar (#listen = yellow round play + "האזנה", speed = one WhatsApp-style button #rate 1×→1.3×→0.7×, metronome icon toggle, mic #followGame icon-only on phones), view settings row .cfg (צבעים · שמות התווים · טאבים) above the sheet (centred on phones), keys as folder tabs .ktabs on the sheet, game + print (.kgame/.kprint) at the left end of the key-tab row (.krow). Mockups tried and rejected: pills, settings sheet, dark player, icons in circles, view options inside the sheet. IN PRODUCTION 8.12 (approved): it only changed song pages, so the game's root files didn't change — build_main's list will still show beta commits 97f5523…9a4a4b9; they are already live, skip them when showing Mali the next list.
IN PRODUCTION 8.12: header link 'משחק קריאת תווים' instead of 'המשחק' (07348d0, beta only; phones hide the header icons so it fits). Goes with the next production build.
DONE 5.12: song-page buttons redesigned (icons, open key selector in blue, toggles for colours/names aligned left).
Key choice per song (Mali's rules): 3 keys, not too low, few sharps/flats; labels in full ("סול מז'ור").
Song pages: change key + choose instrument together (range, transposing instruments: trumpet/sax, trombone in bass clef) — postponed by Mali · Song view: scroll smoothly instead of turning every two lines · Progress bar for the 20 notes · decluttering the round summary · timed challenge mode · hall-of-fame invite after good rounds / weekly table ·
writing the copyright-free holiday melodies into the songs mode (list: https://claude.ai/artifact/DzrVd6gENAuk3dAMSikwib) ·
rhythm game later.

## Jump with the marker (10.12, IN PRODUCTION + SITE 10.12 — approved by Mali; site.jump=true)
- Mali's idea 10.12 ('קפיצה עם הסמן קדימה'). song_pages.py JUMP → PAGE.jp. Tap/click a note on the sheet (nearest note to the tap, on that line):
  nothing playing → the marker waits there (light blue, MK.cue, CUE = index) and listening / Space / the mic follow start from it;
  listening → goes on from that note (keeps pause state); following with the mic → waits for that note. ← / → move one note.
  Repeats: a tapped note takes the next time it sounds (seqOf). Piano pages: taps pick the nearest beat column (rect.on); mic follow on piano starts from 0.
  Playing bar hint: 'לחיצה על תו = קפיצה אליו'. stop() forgets the cue.
- Fixed with it: the old-piano fallback in piano() was commented out by a '//' comment on the same line (only mattered if the new piano failed to load).

## התווים שלי — the visitor's own sheet music (BETA 10.12, scheduled task Mali asked for)
- Page: beta/shirim/sheli/ (built by dev/sheli.py from the can-can song page; song_pages.py calls it at the end, beta only). Code: beta/shirim/sheli.js + sheli.css.
  Views: ./ = list · ./#new and ./#edit/<id> = editor · ?s=<id> = the song page (song.js loaded after the DOM is filled; PAGE.more = 'mine:more.html', a fetch override serves the extra sheets / size ladder).
- Storage: IndexedDB 'rediez-mine' store 'songs' in the visitor's browser only (nothing sent anywhere). Record: {id,t,c,inst:'one'|'piano',m,key,ks,pk,bpm,notes:[{p:'G4',b,r}],rh,lh (piano, p may be a chord 'C4+E4'),file (Blob),fileName,fileType,created,updated}. Auto-saved while typing.
- Upload: PDF or picture, shown next to the typing (PDF via self-hosted pdf.js 3.11.174 in beta/shirim/vendor/pdfjs, Apache-2.0), and under 'הקובץ המקורי' on the song page.
- Typing: on-screen keyboard (2 octaves, white keys take the key signature), lengths + dot, ♯/♭/♮ for the next note, rest = added after the note, chips with bar lines (click = select → replace / delete), 'עריכה כטקסט' in the songs.js form. Piano: each hand separately, '+ לאקורד', the right hand = upper voice, the left hand = lower voice of dev/piano_sheet.js's drawer.
- Drawing: one staff = the game's own sheetSVG from a hidden copy of the game (../../?render=1) — game.js now collects its song passes in PREP and has tavli.prep(song). Piano = beta/shirim/piano_sheet.js (dev/sheli.py builds it from dev/piano_sheet.js + glyphs); listening data = pplay() in sheli.js, a port of dev/pieces/piece.py play() without marks.
- Not in v1 (decided alone, to confirm with Mali): no automatic recognition (oemer: ~108MB of models, doesn't run on today's onnxruntime/TF here; nothing usable runs inside a browser) · no game practice for own sheets · no pickup for piano · one voice per hand · colours off / note names on by default · page is noindex · not in the site menu yet. Privacy policy will need a line about this local storage before production.
- Tester: check_site.py treats sheli/ as a list page (song checks only for pages with const PAGE).
- 11.12: Mali wants reading from a picture. Prototype dev/omr/omr.py (Python + OpenCV, no AI, to be ported to JS for the browser): staves → remove lines → filled heads (fill + opening) / hollow heads (small enclosed holes, measured with the lines) → stems → bar lines → skips clef + time signature.
  Results: dev/omr/test-twinkle.png (Mali's picture) 35/35 notes right · the site's own ode-to-joy PDF: 28/31 (misses: dot, eighth note, one stray). Not yet: dots, eighths/beams, rests, key signature, accidentals, reading the time signature.

