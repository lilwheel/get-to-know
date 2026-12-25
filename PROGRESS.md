# Progress

New session? Read this first, then resume from the next unticked step.

## Keystone session and links

- Keystone Claude Code session (the main session for this project): https://claude.ai/code/session_01FVN9H83TR3msWmCh1Edhze
- Live app preview (private artifact): https://claude.ai/artifact/CSiwSJaMrGSzxJuE2PwPme
- Question bank review page, with flags and notes (private artifact): https://claude.ai/artifact/PmsGAGhqcdNDhRqj2JYrvB
- GitHub repo: https://github.com/lilwheel/get-to-know
- Live app (GitHub Pages, from main): https://lilwheel.github.io/get-to-know/
- Before fixing questions, read the flags saved on the review page (collection `flags`, one document per question id).

## Steps

- [x] Step 1 — Project setup (2026-11-25, commit ae87f0a)
- [x] Step 2 — Data schema, sources and validator (2026-11-25, commit ae41cfc)
- [x] Step 3 — Card UI and swiping (2026-11-25, commit e5c7194)
- [x] Step 4 — Sections, levels and shuffler (2026-11-25, commit ef795be)
- [x] Step 5 — 18+ gate (2026-11-25, commit 88c6812)
- [x] Step 6 — Theming and polish (2026-11-25, commit 4a33290)
- [x] Step 7 — Question bank (7a–7f, then 7g top-up)
  - [x] 7a — Icebreaker Level 1 (2026-11-25, commit 84b53ed, 300 questions)
  - [x] 7b — Icebreaker Level 2 (2026-11-25, commit 02c9901, 300 questions)
  - [x] 7c — Icebreaker Level 3 (2026-11-25, commit 5f2b395, 300 questions)
  - [x] 7d — Dating Level 1 (2026-11-25, commit 7495169, 300 questions)
  - [x] 7e — Dating Level 2 (2026-11-25, commit c92efd1, 300 questions incl. 50 adult)
  - [x] 7f — Dating Level 3 (2026-11-25, commit 556ee37, 300 questions incl. 50 adult)
  - [x] 7g — Top up to ~2,000 and switch the app to the real bank (2026-11-25, commit dcf200d, 2,000 questions)
- [x] Step 8 — Final check and deploy (2026-11-25, commit 27c48b4; live on GitHub Pages)

## Phase 2: Friends & Teammates

Plan: `PHASE2_PLAN.md`, kept next to `BUILD_PLAN.md` in the folder above this project.

Decisions:
- P2-3 (2026-11-25): every dare is done by the whole table. Dare cards show "Whole table"; no extra field in the data.
- P2-6g (2026-11-25): the 18+ top-up is additive. New 18+ questions are added on top of the 300 regular
  questions per level (for example, 40% of 300 = 120 18+ questions), never by turning regular ones into 18+.
  Confirmed (2026-11-25): target is 40% of the 300 regular questions = 120 18+ questions each at Dating L2 and L3.
  The 50 existing ones count, so 6g writes 70 new 18+ questions per level (140 in all).

- P2-4b (2026-11-25): regular pools reshuffle when they run out, as before. The 18+ pool does not:
  once every 18+ card at a level has been shown, that level deals regular cards only (no 18+ repeats)
  until "Reset seen cards".

- [x] P2-1 — 18+ count and data schema update (2026-11-25, commit 5e58241). Before: Dating L2 50/350 (14.3%), L3 50/350 (14.3%), L1 0.
- [x] P2-2 — Sources (2026-11-25, commit ed358e6, 12 added, 0 dropped)
- [x] P2-3 — Third section on screen (2026-11-25, commit 02197c7; 10 sample cards in data/sample-friends.json)
- [x] P2-4 — Party mode toggle (2026-11-25, commit ce74112; 6 Party sample cards)
- [x] P2-4b — 18+ card frequency (Dating) (2026-11-25, commit e1b7af8; 30 swipes: L1 0, L2 6, L3 10 adult)
- [x] P2-5 — Theme (2026-11-25, commit 0c2e5e0; friends + friends-party pass WCAG AA)
- [x] P2-6 — Card bank
  - [x] 6a — Friends Level 1 (2026-11-25, commit d22ba74, 200 cards: 120 questions, 80 dares)
  - [x] 6b — Friends Level 2 (2026-11-25, commit b6e8098, 200 cards: 120 questions, 80 dares)
  - [x] 6c — Friends Level 3 (2026-11-25, commit 7705608, 200 cards: 120 questions, 80 dares)
  - [x] 6d — Party Level 1 (2026-11-25, commit 4700126, 200 cards: 120 questions, 80 dares)
  - [x] 6e — Party Level 2 (2026-11-25, commit b1531d3, 200 cards: 120 questions, 80 dares)
  - [x] 6f — Party Level 3 (2026-11-25, commit 355f203, 200 cards: 120 questions, 80 dares)
  - [x] 6g — Dating 18+ top-up (2026-11-26, commit b74a577; L2 and L3: 120 18+ each, 40% of 300 regular)
- [x] P2-7 — Final check and deploy (2026-11-26, review fixes 8c653d1)

## Phase 3: Flower Field Theme (look only)

Plan: `PHASE3_PLAN.md`, next to `BUILD_PLAN.md` in the folder above this project. Phase 2 (6g and P2-7) was finished after Phase 3.

Decisions (2026-11-25):
- Fonts are self-hosted (Latin subsets of Zen Maru Gothic 500/700 and Mochiy Pop One in `fonts/`), not loaded from Google, so no visitor data goes to a third party.
- `--leaf`, `--rose` and `--periwinkle` may be nudged lighter so `--ink` text on them meets WCAG AA (unadjusted: 3.47, 2.75, 4.41).
- The dialog backdrop becomes a solid fill of the section's background colour instead of a see-through dimming wash.
- Section colour changes keep the solid-layer opacity cross-fade (only transform and opacity animate), which looks like a 200 ms colour change.

- [x] P3-1 — Audit and tokens (2026-11-25, commit a9b9fac)
- [x] P3-2 — New palette, fonts and ink style (2026-11-25, commit 64e8a6c)
- [x] P3-3 — Section themes and toggle states (2026-11-25, commit 07ddab4)
- [x] P3-4 — Manga details (2026-11-25, commit 2825824)
- [x] P3-5 — Final check and deploy (2026-11-26, commit 63315de; live on GitHub Pages)

## After Phase 3

- [x] Research facts in card footnotes (2026-11-26): "Did you know?" findings from 55 checked studies and pages replace the "why" lines; every fact was re-checked by an independent reader against the raw abstract, and disputed or unconfirmable findings were dropped. 106 cards reworded after a phrasing review of all 3,340. Short-card layout added so footnotes fit on small phones.

## Phase 4

Paused — not started (wording toggle moved to Phase 5). Card ratings are not being built. Since then: Phase 8 added card feedback for Barkada Nights only (Rate this, a link to a Google Form).

## Phase 5: Remove sound, layout fix, drink wording, share as image

Plan: `PHASE5_PLAN.md`. Evaluation and working notes: `docs/PHASE5_EVALUATION.md`.

- [x] P5-0 — Quick evaluation (2026-11-26, no code changes)
- [x] P5-1 — Remove sound (2026-11-26, commit 2eb7aec)
- [x] P5-2 — Layout fix for small and short screens (2026-11-26, commit 27cccb5)
- [x] P5-3 — Drink wording: data (2026-11-26, commit d88e677; 69 cards with Classic wording)
- [x] P5-4 — Drink wording: setting (2026-11-26, commit 258084a; "Include 18+ wording", plus 18+ backgrounds)
- [x] P5-5 — Share button and card image (2026-11-26, commit af17b90; merged with P5-6 as approved)
- [x] P5-6 — Saving on every device (2026-11-26, commit af17b90; confirmed by the owner on iPhone (Photos) and Android (gallery))
- [x] P5-7 — Final check and deploy (2026-11-26, commit 63c8e46; live on GitHub Pages, release 2026-11-26.13)

## After Phase 5

- [x] Data audit (2026-11-26): all 78 study and source links re-checked (PubMed IDs, DOIs and page titles match). Every card reviewed for fact and source fit: 1,310 facts re-matched to cards they suit, 255 "Card idea" credits fixed (e.g. Party cards no longer credited to Google research). 24 cards reworded (British "film", Party safety, near-duplicates, Dating cards that assumed the couple lives together).

## Phase 6: We go way back, and leaner footnotes

Plan: `Getting to Know — Phase 6 Build Plan` (owner's copy). Evaluation and working notes: `docs/PHASE6_EVALUATION.md`. One step at a time; wait for "continue" after each checkpoint.

- [x] P6-0 — Evaluation (2026-11-29, no code changes)
- [x] P6-1 — Schema and validator (2026-11-29, commit cc28e58; merged with P6-2 as approved)
- [x] P6-2 — Footnote cleanup (2026-11-29, commit cc28e58; 731 cards keep a finding, 2,609 show only the source)
- [x] P6-3 — Nostalgic cards (2026-11-29, commit be5bebc; 60 / 50 / 40, 128 questions and 22 dares, 28 with a finding)
- [x] P6-4 — The switch (2026-11-29, commit d3c8d47; 30 swipes: 15 nostalgic with Party mode off and on, at every level)
- [x] P6-5 — Final check and deploy (2026-11-29, commit 0eee34b; live on GitHub Pages, release 2026-11-29.3; confirmed by the owner on a phone)

## Phase 7: Big Groups warm-ups (the section is called Large Groups)

Plan: `Getting to Know — Phase 7 Build Plan` (owner's copy). Evaluation and working notes: `docs/PHASE7_EVALUATION.md`. One step at a time; wait for "continue" after each checkpoint.

- [x] P7-0 — Evaluation (2026-11-29, no code changes)
- [x] P7-1 — Schema, sources and validator (2026-11-29, commit 813afe4; 11 sources added, 0 dropped)
- [x] P7-2 — Section and setup form (2026-11-29, commit d62e3ee; 10 sample cards)
- [x] P7-3 — Cards, modes and timers (2026-11-29, commit 8c9bebd; four modes after the owner dropped 1-2-4-All)
- [x] P7-4 — Card bank (2026-11-29, commit 035f3ed; 300 cards, 75 per mode, every age band 74+ per mode)
- [x] P7-5 — Online and accessibility check (2026-11-29, commit b3ef23d; projector text enlarged, contrast checker fixed)
- [x] P7-6 — Final check and deploy (2026-11-29, commit c4f56a0; live on GitHub Pages, release 2026-11-29.17; real-phone check by the owner pending)

## After Phase 7

- [x] Swiping: removed a separate "pop" animation that fought the spring motion and made the next card dip and swell (2026-11-29, commit 239dd69).
- [x] Big view: a magnifier button shows the card on top full-screen, as large as it fits, with Large Groups' mode, instruction and live timer; arrow keys still change cards (2026-11-29, commit 9174ff4).
- [x] Code sweep: two CSS media rules that a later base rule overrode (phone title size, setup form header) moved after it; duplicated code tidied (2026-11-30, commit 9843a61).

## Phase 8: Beta area, Barkada Nights and card feedback

Plan: `PHASE8_PLAN.md` (owner's copy). Evaluation and working notes: `docs/PHASE8_EVALUATION.md`. One step at a time; wait for "continue" after each checkpoint.

- [x] P8-0 — Evaluation (2026-12-15, no code changes)
- [x] P8-1 — Beta area (2026-12-15, commit f18ddcd)
- [x] P8-2 — Barkada Nights section, schema and validator (2026-12-15, commit 37fb8d7; 10 sample cards)
- [x] P8-3a — Card bank: Level 1 (Kanal) (2026-12-15, commit 407ef17; 50 cards, 30 questions and 20 dares)
- [x] P8-3b — Card bank: Level 2 (Kanalers) (2026-12-15, commit 6773ee3; 50 cards, 30 questions and 20 dares)
- [x] P8-3c — Card bank: Level 3 (Kanalest) (2026-12-15, commit 45dbf52; 50 cards, 30 questions and 20 dares, reviewed for punching down)
  - Voice rewrite of all three levels in the barkada voice (2026-12-16, commits a60c2a3 and df23186)
- [x] P8-4 — Rate this button (2026-12-16, commit fada8d3): Barkada Nights toolbar link to the Google Form (card id prefilled), "✓ Rated" kept in localStorage
- [x] P8-5 — Feedback script and prompt (2026-12-16, commit a76ce25): scripts/ingest_feedback.py writes feedback/REPORT.md (git-ignored); docs/FEEDBACK_PROMPT.md; tested with a made-up CSV (low stars, mostly-drop, unknown and blank ids, pipes and line breaks in comments)
- [x] P8-6 — Accessibility and layout check (2026-12-16, fix in commit 3b592f1): Beta area and Barkada Nights at all sizes; keyboard only (Beta button, modal 18+ gate with focus on Cancel, Rate this focus ring); under-cards inert; reduced motion; WCAG AA. Fixed: home screen now scrolls to the open Beta area on short phones
- [x] P8-7 — Final check and deploy (2026-12-16, commit 3dc4cb4; release 2026-12-16.3): data/sample-barkada.json merged into data/questions.json and deleted (150 Barkada cards); README covers the Beta area, Barkada Nights and the feedback loop; every section re-tested at 375×667

## Maintenance (2026-12-16)

- [x] New card batch: 527 cards. Icebreaker +32 per level, Dating +32 / +35 / +35 (10 of each deeper level 18+), Friends & Teammates +35 per level (15 Party, 4 nostalgic, about 13 dares each), Large Groups +32 per mode, Barkada Nights +32 per level (19 questions, 13 dares). Bank: 4,467 cards.
- [x] Consistency pass across README, PROGRESS, docs and code comments (historical evaluations kept, with "Since then" notes). Feedback report: flags now need 3 of the answers they're based on; a stray "10" no longer reads as 1 star. Release tag 2026-12-16.4.
- [x] Bug fixes: when one Large Groups setup runs out and reshuffles, only its own cards become unseen again (other modes and ages keep their seen cards); check_contrast.py now fails on a missing or misspelt theme block instead of passing on neutral colours. Release tag 2026-12-16.5.

## Phase 9: Feedback everywhere, More area, About the cards, Meaningful Movements

Plan: `PHASE9_PLAN.md` (owner's copy). Evaluation and working notes: `docs/PHASE9_EVALUATION.md`. One step at a time; wait for "continue" after each checkpoint.

- [x] P9-0 — Evaluation (2026-12-25, no code changes)
- [x] P9-1 — More area (2026-12-25, commit 169dfcb, release 2026-12-25.1): Beta renamed to More; Barkada Nights (Beta sticker kept), About the cards and Support these Meaningful Movements; #about and #support addresses with Back; both pages are empty shells for now
- [x] P9-2 — Feedback everywhere (2026-12-25, release 2026-12-25.2): ★ Rate link in every card's footnote (Barkada Nights cards get a slim "Original card" footnote, and lose the toolbar button; commit de709e4); feedback report grouped by section, with a column-order fallback; FEEDBACK_PROMPT.md covers each section's rules. Tested with a made-up CSV in three wordings
- [x] P9-3 — About the cards page (2026-12-25, commit c08d608, release 2026-12-25.3): built from data/frameworks.json, sources.json, the card bank and CONFIG; validator checks every framework and used source; two Gottman sources now point to gottman.com. 11 cards close to their sources reworded (docs/PHASE9_EVALUATION.md); by the owner's choice, the page doesn't claim every question is original
- [x] P9-4 — Support these Meaningful Movements page (2026-12-25, commit d95f4f6, release 2026-12-25.4): reads data/movements.json, with validator checks. The list is empty for now ("Check back soon"); the filled page was tested with made-up entries. **To do: add the owner's organisations and check each link**
- [x] P9-5 — Accessibility and layout check (2026-12-25, commit 77288b2): More area, both pages and Rate in every section at the four sizes; keyboard only; screen reader names; reduced motion; WCAG AA. No app fixes needed. check_contrast.py now also covers footnote links and page panels. Notes in docs/PHASE9_EVALUATION.md
- [x] P9-6 — Final check and deploy (2026-12-25): every section, switch, level, Save, big view, Rate and both pages re-tested on the live site at phone size; README covers the More area, both pages and their data files, and feedback in every section

Open items for the owner: the organisations for data/movements.json; the Google Form's public title and wording; a test on a real phone.
