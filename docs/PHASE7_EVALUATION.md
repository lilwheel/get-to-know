# Phase 7 evaluation: Big Groups warm-ups

Working summary for Phase 7. Later steps refer to this instead of re-reading whole files.

Plan names vs the app: "Share" is the **Save** button (the floppy disk, top right of the header since Phase 5). The section id is `groups`.

## 1. How the new section fits the current code

| Part | Reuse as is | Extend |
| --- | --- | --- |
| Start screen (`renderSectionButtons`) | One button per `CONFIG.sections` entry, wearing its theme | Four buttons don't fit at 1024 × 600 (three already overflow by 16 px), so it needs a 2 × 2 grid on wide screens (section 6) |
| Card stack, swipe, Back/Next, arrow keys (`cards.js`, `swipe.js`) | All of it | The card body gets an optional instruction line and a timer row (in the Pass button's slot, since Groups has no Pass) |
| Shuffler (`shuffler.js`) | Pools, no-repeat, reshuffle, seen cards | Groups has no levels and filters by mode, age and online (section 2) |
| Toolbar above the card | `.card-toolbar`, `fitCardToolbar()` | Left: a settings (gear) button in place of the switches. Right: a mode chip ("Pair Share · about 2 min") in place of the level control |
| Dialogs (`dialog.js`) | The shared `<dialog>` and `askToConfirm` | The setup form is a second dialog in `index.html` (the same style as `#save-preview`). The "?" help needs a one-button info dialog: `askToConfirm` gains an optional "no Cancel" mode instead of a copy |
| Theme (`theme.js`, styles) | `[data-theme]` roles, backdrop layers, contrast check | New `groups` theme and tokens (section 3) |
| Save image (`card-image.js`) | Drawing, fonts, footnote, credit | The level flowers are swapped for the mode and time (section 4) |
| Saved place (`savePlace`/`loadPlace`) | Section and card id | `loadPlace` requires an integer level, so Groups saves `level: null` and the check allows it for sections without levels |
| Footnote | Phase 6 rule as is | Only a source link on most Groups cards (see question 6) |
| Validator | All checks | Groups rules (P7-1) |

**New code (small, in its own module):** `js/groups.js` holds the setup form (read and write the setup, enable Start, the online rule, help pop-ups) and the two timers. `app.js` only calls it, so the other sections' code paths stay as they are.

**Section settings in CONFIG:** `CONFIG.sections.groups` gets `usesLevels: false` and `setupForm: true`. `CONFIG.groups` holds the five modes (name, one-line instruction, help text, online line, available online yes/no), the time table, the age bands, group sizes, the countdown (10 s) and pair timer (30 s each) lengths, and every label. Renaming the section or tweaking a time is a CONFIG edit. Since then: four modes (see "Mode change" below).

## 2. Mode, age and online filtering in the shuffler

- **No levels:** Groups cards have no `level`. `poolKeyOf` uses `level ?? 'all'`, so every Groups card sits in one pool, `groups-all-general`. Other sections' pool keys don't change.
- **Filter at deal time:** `dealNext(section, level, options)` gains an optional `options.matches(question)`. `dealFromMainPool` takes the next card in the shuffled pool that matches (scanning from the end, about 300 cards at most) and leaves the rest where they are. When no unseen card matches, it reshuffles as today, then picks a match. No match at all means the existing "no cards" card, with the message "No cards for this setup yet. Try another age or more modes."
- **The filter:** `app.js` builds it from the setup: the card's `mode` is ticked, its `ages` include the chosen age, and online mode excludes Move and Mix & Mingle. Other sections never pass `matches`, so their dealing is exactly as before.
- **Random order across modes:** one shared pool means cards from every ticked mode come up mixed, with the usual no-repeat rule. Changing the setup mid-visit calls `refreshUpcoming()`, as a level change does today, and keeps the card on top.
- **Safety:** pools are per section, and the mixed-in kinds (18+ and nostalgic) only act in their switch's section, so Groups can't receive them. The validator makes it impossible for a Groups card to have `adult`, `party` or `nostalgic` true.

## 3. Section theme: lavender and mauve

New tokens in the same soft, solid style, with `--ink` text:

| Token | Hex | Use | Ink contrast |
| --- | --- | --- | --- |
| `--lavender-light` | `#E4D8F0` | Page background | 8.04 : 1 |
| `--lavender` | `#C8B4E3` | Primary buttons (Next, Start) | 5.80 : 1 |
| `--lavender-shade` | `#BCA4DC` | Pressed primary buttons | 4.96 : 1 |
| `--mauve` | `#CC9AC2` | Accent: mode chip, switch "on", timer ring, ticked boxes | 4.69 : 1 |

- **Distinct from Icebreaker:** periwinkle `#94A7DD` sits at hue 224° (blue). The lavenders sit at about 266–270° and the mauve at 313° (pink-purple). The Icebreaker page is leaf green, so the two sections never look alike.
- **WCAG:** all four meet AA (4.5 : 1) for ink text. The ink outline and knob on mauve are at 4.69, above the 3 : 1 needed. P7-2 adds `groups` to `check_contrast.py`.

## 4. Save images for this section

- **Card:** the same as other sections: the question, ink outline and hard shadow. The one-line instruction sits under the question in the muted style (e.g. "Turn to a partner: 30 seconds each, then swap").
- **Under the card:** in place of the level flowers, the mode and time, e.g. "Pair Share · about 2 min", using the time for the chosen group size. The "Getting to Know" credit stays.
- **Footnote:** "Card idea: …" or, if the card has one, the finding, as in Phase 6.
- **No countdown or timer** in the picture.

## 5. Proposed order

1. **P7-0:** this report.
2. **P7-1:** schema, sources and validator.
3. **P7-2:** section and setup form, with sample cards and the theme.
4. **P7-3:** cards, modes and timers.
5. **P7-4:** card bank.
6. **P7-5:** online and accessibility check.
7. **P7-6:** final check and deploy.

I'd keep the plan's order. Each step is testable on its own, and P7-2 and P7-3 are both large UI steps, so merging them would make one very big checkpoint.

**Where effort is saved**
- The shuffler gets one generic `matches` filter rather than Groups-specific dealing.
- The info pop-up reuses the existing dialog.
- The timers share one small countdown helper.
- P7-1 fixes all the data rules first, so the bank in P7-4 is validated round by round as it's written.
- P7-5 mostly re-runs the P7-2/P7-3 checks with the real bank.

## 6. Risks and questions

**Risks**
- **Start screen height.** At 1024 × 600 the three buttons already overflow by 16 px. With four, I'll use a 2 × 2 grid on wide screens (820 px and up) and slightly shorter buttons on short screens. Phones keep a single column and scroll a little, as today.
- **Form height.** The form has four items: 3 size chips, 3 age chips, the online switch, and 5 modes each with "?". That's tight at 1024 × 600 and 375 × 667. The plan: chips in one row each, and modes in two columns on wide screens. On narrow screens the modes are compact rows (44 px tap targets) and the "?" sits beside the label. If it still doesn't fit, the age and size rows share a line on wide screens. P7-2 measures it.
- **Projector readability.** Card text already scales with the card. P7-5 checks it from a "back of the room" view at 1280 × 720 and 1024 × 600, and may raise the instruction line and mode chip sizes there.
- **Two blocked sources:** the Medium 1-2-4-All guide and GroupDynamix block scripts with a bot check (403). In P7-1 I'll open both in the browser and drop either if it doesn't load. The other nine load (two are PDFs). PubMed 27519614 is a short descriptive report (Mahoney et al., 2016), with no measured effect. It works as a source credit but not as a "Did you know?" finding.
- **Saved place.** Groups has no level, so the saved-place check must accept that for Groups only. Covered in P7-2.

**Questions**
1. **Name:** keep "Big Groups"? Proposed start-screen line: "Warm-ups for a whole room".
2. **Think & Pop countdown:** I'd show the question during the 10 seconds (so people have something to think about), with "Think quietly… 10" counting down below it, then "Call out your answers!". Skip ends the countdown at once. Is that what you meant by "before the question can be answered"?
3. **Where things sit:**
   - The mode name and time go top right (as the plan says).
   - The one-line instruction goes on the card under the question.
   - The timer buttons ("Start countdown" / "Start 30 s timer") go where Pass sits in Friends.
   - Save stays top right of the header, as in every other section. The plan's "Back, Next and Share at the bottom" layout is the one you changed in Phase 5. OK?
4. **Time table** (minutes, one number each). Large already includes the extra minute for Move and Mix & Mingle:

   | Mode | Small | Medium | Large |
   | --- | --- | --- | --- |
   | Think & Pop | 1 | 2 | 2 |
   | Pair Share | 2 | 2 | 2 |
   | 1-2-4-All | 8 | 10 | 12 |
   | Mix & Mingle | 4 | 5 | 6 |
   | Move | 2 | 2 | 3 |

5. **Reopening the section:** should the setup form open every time Big Groups is chosen, pre-filled with the last choices (so a new class can be set up quickly)? Or should it go straight back to the cards when there's a saved setup this session? I'd open the form pre-filled.
6. **Footnotes:** most Groups cards would show only their "Card idea" source, because the existing findings are about pairs, couples and teams. I could check one or two classroom findings (for example think-pair-share or equal speaking time) to add where they fit, or leave Groups source-only. Which do you prefer?
7. **Card ids:** `grp-pop-0001`, `grp-pair-0001`, `grp-124-0001`, `grp-mix-0001`, `grp-move-0001`. OK?

## Decisions (owner, 2026-11-29)

1. **Name: "Large Groups"**, start-screen line "Warm-up Exercise for the Room". Section id stays `groups`.
2. **Timers never block and have no buttons.** Some facilitators read the cards while planning a class, not live. Think & Pop shows a 10-second "think first" countdown that starts by itself when the card appears, and the question is always visible. There's no Skip and no Start. Pair Share works the same way: a 30-second timer, a "Swap" moment, then 30 seconds more. The plan's Skip button and "optional to start" are replaced by this.
3. **Layout as proposed:** the mode and time go top right, the instruction on the card under the question, the timer where Pass sits in Friends, and Save in the header.
4. **Time table as proposed** (for now).
5. **The setup form opens every time** Large Groups is chosen, pre-filled with this session's last choices.
6. **Find more findings:** in P7-1, look for checked classroom findings (e.g. think-pair-share, equal speaking time, warm-ups), verified against abstracts like the existing ones. Add the ones that pass; Groups cards show one only where it fits (Phase 6 rule).
7. **Card ids as proposed:** `grp-pop-`, `grp-pair-`, `grp-124-`, `grp-mix-`, `grp-move-` + 4 digits.

**Start screen: keep the current layout, and split the Icebreaker button** into two halves side by side: Icebreaker on the left, Large Groups on the right. Friends & Teammates and Dating keep their full-width buttons below. Checked with a mock-up (no code changed):
- Halves are 184 px wide on wide screens and 156–164 px on phones (with equal columns: `minmax(0, 1fr)`).
- At today's text size, "Large Groups" wraps to two lines, so the row is 194 px tall (218 px on phones) against 134 px for a full button.
- The fix: a slightly smaller name size in the split row, so "Large Groups" stays on one line where it fits, and tighter title spacing on short screens. Today 1024 × 600 already overflows by 16 px; the goal is no scrolling there. Phones may scroll slightly, as they do now.
- This replaces the 2 × 2 grid idea in section 6.

**Split button follow-up (owner: halves must be evenly split).** Second mock-up with `grid-template-columns: minmax(0, 1fr) minmax(0, 1fr)`: both halves are exactly the same size (164 × 177 px at 375 wide, 184 × 192 px at 1024 wide), with equal heights. "Large Groups" sits on two lines at any readable size in a half this narrow, balanced against Icebreaker's two-line description. The split row's name size is `clamp(1.15rem, 4.9vw, 1.45rem)`. At 1024 × 600 the screen is 44 px too tall, so P7-2 tightens the title and gaps on short screens to remove the scroll.

## P7-1 notes (2026-11-29)

**Sources (all 11 added, none dropped).** Each opened first. Nine load from a script. The Medium 1-2-4-All guide and GroupDynamix block scripts but load and match in a browser. The Kagan article link was switched to https (same page). The UC San Diego PDF's own title is "Activities for Facilitating Introductions". Frameworks: "Kagan: Structures" (4), "Liberating Structures" (3), "Large-group facilitation" (4).

**Findings checked for P7-4** (added with the cards, so none sits unused; the validator flags unused facts):
- **Freeman et al., 2014** (PNAS, PubMed 24821756): "Across 225 studies of university science courses, students in lecture-only classes were 1.5 times more likely to fail than those in active-learning classes." Evidence: "students in classes with traditional lecturing were 1.5 times more likely to fail than were students in classes with active learning."
- **Smith et al., 2009** (Science, PubMed 19119232): "After talking a question over with neighbours, students understood it better, even when no one in the group knew the answer at first." Evidence: "peer discussion enhances understanding, even when none of the students in a discussion group originally knows the correct answer." Fits Pair Share and 1-2-4-All.
- **Watson et al., 2017** (meta-analysis, PubMed 28841890): "In primary school studies, lessons with physical activity helped children stay on task in class." Evidence: "classroom-based physical activity had a positive effect on improving on-task and reducing off-task classroom behaviour". These were primary-age children, which the wording says. Fits Move and Mix & Mingle.
- **Rowe, 1972** (ERIC ED061103): "When teachers waited three to five seconds for answers instead of about one, pupils gave longer answers and more joined in unasked." Evidence: "When these two 'wait times' are extended to three to five seconds … There are increases in the length of the response, the number of unsolicited appropriate responses". Fits Think & Pop's 10-second think time.
- **Existing facts that suit Mix & Mingle:** `weak-ties-happiness` (students feel happier on days they talk with more classmates), `liking-gap` and `starting-is-the-hard-part`. P7-4 adds "groups" to their `sections` where cards use them.
- **Not used as a finding:** Mahoney et al. 2016 (a descriptive report with no measured effect; it's a source only), and Woolley's collective-intelligence study (dropped in an earlier audit as disputed).

**Validator.** Groups rules as planned, plus a child-safety word list. A rejection test with 11 test cards caught every broken one: 18+, party and nostalgic set to true, a Move card without options, a banned word ("crush"), a level, a bad age, an id that didn't match its mode, and a dare type. The near-duplicate check also caught a test card too close to an Icebreaker card, which keeps the Groups bank its own.

**Shuffler.** Cards without a level share one pool per kind (`groups-all-general`). Other sections are unchanged.

## Mode change (owner, 2026-11-29, after P7-2)

- **1-2-4-All removed.** It's an idea-building structure (8–12 minutes), closer to the problem-solving prompts this phase leaves out than to a warm-up. Every remaining mode takes 1–6 minutes.
- **Mix & Mingle is now "Speed Sharing"** (`speed_sharing`, ids `grp-speed-`).
- **Move is now "This or That"** (`this_or_that`, ids `grp-this-`). "The Boat is Sinking" was considered and turned down: it's a known game with different rules (form groups of a called number).
- **Four modes, still 300 cards:** about 75 per mode, with each age band at least 30 per mode.
- The Liberating Structures 1-2-4-All source stays in `sources.json`. Liberating Structures' Impromptu Networking still backs Speed Sharing.
- Sample cards: 8 (2 per mode).

## P7-5 notes (2026-11-29)

- **Projector text was too small.** At 1280 × 720 the card was capped at 480 px wide and fell into the short-card sizes: an 18 px question, 13 px instruction. Large Groups on screens 900 px and wider now gets a 960 px card and text sized by screen height. At 1280 × 720 that's a 40 px question, 22 px instruction and 36 px timer; at 1024 × 600, 33, 18 and 30. No overflow across 80 cards.
- **Timer pre-fill.** A card sliding in showed an empty timer outline until it settled. Timers now start with their first words ("Think quietly… 10").
- **Contrast checker bug.** `check_contrast.py` matched the new `body[data-theme="groups"]` projector rule instead of the theme block, so Large Groups was being checked with the start screen's colours. It now only matches a selector at the start of a line. The real lavender and mauve pass (lowest 4.69:1).
- **Checks passed:** each mode alone; Online with all four (only Think & Pop and Pair Share are dealt); age filter (no card outside the chosen band); help text with Online; keyboard-only flow (home → form → modes dropdown → Start → arrow keys → gear → Escape); screen-reader announcement (mode, time, question, instruction).
