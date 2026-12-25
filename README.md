# Question Cards

**Ask each other anything. If it's awkward, blame the cards.**

Swipeable question cards for getting to know each other. There are four sections, plus a More area on the homepage with Barkada Nights (still in beta) and two reading pages, About the cards and Support these Meaningful Movements:

- **Icebreaker:** first dates and people who have just met.
- **Large Groups:** warm-ups for a whole room (classes, lectures, youth groups, training), ages 12 and up. A setup form (with a Home button) picks the group size, audience age, online or in the room, and the modes (Think & Pop, Pair Share, Speed Sharing, This or That) from a dropdown that lists what is ticked and opens by itself when nothing is. Each card shows its mode and time above it (e.g. "Think & Pop · about 2 min", by group size), a one-line instruction under the question, and on Think & Pop and Pair Share a timer that starts by itself and never blocks anything (10 seconds of thinking time; 30 seconds each with a "Swap!"). On a projector or big screen (900 px and wider) the card widens and the text grows with the screen's height so the back of the room can read it (a 40 px question at 1280 × 720). Always clean: no switches. 300 cards, 75 per mode.
- **Friends & Teammates:** a group around a table. Questions plus dares (quick activities for the whole table), with a Pass button on every card, an optional Party mode, and "We go way back" for old friends (half the cards become shared memories and catch-ups).
- **Dating:** couples a few months in. Includes optional 18+ questions.
- **Barkada Nights (Beta):** Filipino barkada humour in Taglish (kanal jokes, swardspeak, Gen Z slang, podcast formats like Hot seat and Spill the tea), adults only behind a once-per-session gate. Plays like Friends & Teammates without switches; levels are Kanal, Kanalers and Kanalest. Original cards, so the footnote says "Original card" instead of linking a source. 246 cards (82 per level, 49 questions and 33 dares each).

The app is a static site: plain HTML, CSS and JavaScript. It has no backend, no build step, no accounts and no tracking.

- Live app: <https://lilwheel.github.io/get-to-know/>
- Repository: <https://github.com/lilwheel/get-to-know>. The repo keeps its original name, "get-to-know", so the web address stays the same.

---

## Contents

1. [Run it on your computer](#1-run-it-on-your-computer)
2. [How the app works](#2-how-the-app-works)
3. [File map](#3-file-map)
4. [Debugging guide](#4-debugging-guide)
5. [The question bank](#5-the-question-bank)
6. [Themes and colours](#6-themes-and-colours)
7. [Saved data](#7-saved-data)
8. [Settings you can change](#8-settings-you-can-change)
9. [Common changes, step by step](#9-common-changes-step-by-step)
10. [Deploying](#10-deploying)
11. [Code conventions](#11-code-conventions)

---

## 1. Run it on your computer

The app loads its questions with `fetch()`, which browsers block for pages opened straight from disk (`file://`). Always run it through a small local web server.

From the project folder:

```
python3 -m http.server 8000
```

- Open <http://localhost:8000> on this computer.
- To test on a phone on the same Wi-Fi, open `http://<this computer's IP address>:8000` on the phone. Windows may ask you to allow Python through the firewall the first time.
- Add `?debug=1` to the address to see debug logs in the browser console, for example <http://localhost:8000/?debug=1>. See [Debugging guide](#4-debugging-guide).
- Add `?save=preview` to try the Save fallback (the picture full-screen with "Press and hold the image to save it") on any device.

Nothing needs installing apart from Python 3, which is used only for the local server and the scripts in `scripts/` (three checkers and the feedback report).

---

## 2. How the app works

### The three screens

| Screen | What's on it |
| --- | --- |
| Start screen | Title, the section buttons in rows from `CONFIG.startScreenRows` (Icebreaker and Large Groups share the top row), then one quiet row with "Reset seen cards · More ▾". More opens the More area below: a short intro and one smaller button for each item in `CONFIG.moreItems`, either a section (Barkada Nights, with its "Beta" sticker) or a link to a page. It's closed on every visit, so the closed homepage never scrolls; opening it scrolls it into view (instantly with reduced motion). The page itself is locked against scrolling (so it doesn't bounce while a card is dragged), so on the start screen the `.app` box is the scroller, letting short phones reach the open More area. |
| Page screen | A Back button, the page's title and its content (`js/pages.js`), in the neutral theme. Each page has its own address, its id in `CONFIG.pages`: `#about` and `#support`. The browser's Back and Forward work, a direct link opens the page (it wins over your saved place, which is kept), and an address that isn't a page is ignored. Leaving a page returns to the start screen with More open. |
| Card screen | A header with Home on the left, the section name in the middle, and the magnifier (big view) and Save (the floppy disk) on the right; a toolbar just above the card with the section's gated switches on the left (18+ in Dating; Party mode, 18+ wording and We go way back in Friends & Teammates; in Large Groups the gear that reopens the setup form) and Go Shallower / three level flowers / Go Deeper on the right (in Large Groups the mode chip instead); the card stack; and Back / Next at the bottom. |

Only one screen shows at a time. A fourth element, the error message, replaces them all if the data can't load. The dialogs (confirmations and gates, the Large Groups setup form, the big view and the saving fallback) open on top of the card or start screen.

### What happens at startup (`js/app.js`, `startApp`)

1. Apply the neutral theme (the start screen's colours).
2. Fetch every card file in `CONFIG.questionFileUrls`, `data/sources.json` and `data/facts.json` together, and merge the card files into one bank. This happens once per visit.
3. If any of them fails, show a plain error message and stop.
4. Read this tab's switches and Large Groups setup from sessionStorage, then build the shuffler (`js/shuffler.js`). It sorts every question into a pool by section, level and kind (normal, 18+, Party or nostalgic), leaving out cards you've already seen.
5. Add the section buttons and the More area's items to the start screen, then connect every button and the arrow keys.
6. If the address names a page (`#about`, `#support`), show it. Otherwise restore your place. If you were on the card screen last time, reopen the same section, level and card (Large Groups only if this tab still has a setup with a mode ticked, Barkada Nights only if its gate was confirmed in this tab). Otherwise show the start screen.

### How a card gets on screen

```
You press Next / swipe / press →
        │
        ▼
cards.js  showNext()      flies the top card off, moves the others up one place
        │
        ▼
cards.js  addCardAtBack() asks app.js for the card at the new back position
        │
        ▼
app.js    getCardAt()     if that position hasn't been dealt yet, asks the shuffler
        │
        ▼
shuffler.js dealNext()    takes the next card from the pool for this section + level
        │                 (plus the 18+ pool, but only in Dating with the switch on,
        │                 or the nostalgic pool in Friends with We go way back on)
        ▼
cards.js  finishMove()    unlocks input and tells app.js which card is now on top
        │
        ▼
app.js    handleCardShown()  marks it seen, saves progress, reads it to screen
                             readers, vibrates / clicks, writes the debug log
```

- **History:** `app.js` keeps every card dealt this visit in `session.history`, so Back can return to earlier cards.
- **Cards in the page:** the page never holds more than three cards: the top card and two behind it.

### Questions, dares and Pass

- A card's `type` is "question" or "dare".
- A dare shows a small **DARE** tag above its text and **Whole table** under it, because every dare is done by the whole table. Screen readers hear "Dare: … Whole table." Barkada Nights sets `dareWho: ''` (a dare there may be for one person), so its dares show only the DARE tag.
- Sections with `hasPassButton: true` in `CONFIG.sections` (Friends & Teammates and Barkada Nights) show a **Pass** button on every card. Pass works exactly like Next, with no penalty; with `?debug=1` it logs `Card passed`.
- Pressing Pass, or the source link, never starts a drag (`swipe.js` ignores presses on links and buttons).

### Levels

- Go Deeper and Go Shallower change `session.level`, between 1 and 3.
- The card on screen stays. The two cards behind it are swapped for cards from the new level (`refreshUpcoming`), so the change applies from the next card.
- If a card is mid-animation, the swap waits until the animation finishes.
- Level names come from `CONFIG.levelNames` (Light, Personal, Deep), or from a section's own `levelNames` (Barkada Nights: Kanal, Kanalers, Kanalest).
- Large Groups has no levels (`usesLevels: false`): the mode chip takes the level controls' place, and its cards are dealt by the setup's modes, age and online setting.

### Gated switches: 18+ (Dating), Party mode, 18+ wording and We go way back (Friends & Teammates)

All four switches are the same shared code, set up in `CONFIG.toggles`. Each section lists its switches in `CONFIG.sections` (`toggles: ['adult']`, `['party', 'adultWording', 'wayBack']` or `[]`), and `js/app.js` builds one switch per entry from the `#switch-template` in `index.html`.

- Off by default. Turning one on opens a dialog, and only **Confirm** turns it on. Cancel or Escape leaves it off. Turning one off never asks.
  - 18+: "Both of you confirm you are 18 or older."
  - Party mode: a short rules screen. Everyone playing is of legal drinking age; any sip can be non-alcoholic, and no one is forced to drink alcohol; no one has to answer questions or do dares they're not comfortable with; look after each other.
  - 18+ wording: a rules screen too. Everyone playing confirms they are 18 or older; any drink can be non-alcoholic, and no one is forced to drink alcohol; no one has to answer questions or do dares they're not comfortable with; look after each other.
  - We go way back: "For friends with history. Expect old memories, catch-ups and a few deep cuts. Skip anything you'd rather not answer."
- **Every switch changes the background while it's on** (`themeWhenOn`): 18+ turns Dating rose (`dating-adult`), Party mode turns Friends apricot (`friends-party`), and 18+ wording on top of Party mode deepens it to tangerine (`friends-party-adult`). With several on, the last one in the section's list wins. We go way back has a `themeModifier` instead: it turns whichever Friends theme is showing to its sepia "old photo" shade (`friends-wayback`, `friends-party-wayback`, `friends-party-adult-wayback`), so every mix of switches looks different.
- **18+ wording** (`adultWording`) shows Party cards' Classic wording (`text_classic`: "drink" instead of "take a sip", no "harmless", no in-card "or passes"). It has no cards of its own (`cardFlag: null`).
  - It `requires` Party mode: until Party mode is on it is shown dashed and can't be changed (its tooltip says "Turn on Party mode first"), and turning Party mode off turns it off too.
  - Like the other switches, a change applies from the next card. Gentle wording is the default in every new tab.
- Each choice is kept in sessionStorage, so it resets when the tab is closed.
- **A switch only ever works in its own section.** The shuffler checks the section itself (`sectionHasToggle` in `js/config.js`), so Party mode can't reach Icebreaker or Dating and 18+ can't reach Icebreaker or Friends, even through a bug in `app.js`.
- **18+:**
  - 18+ cards sit in their own pools and are mixed in at a **fixed rate**: 1 in every 5 cards at Level 2, 1 in every 3 at Level 3, none at Level 1 (`oneInEveryByLevel` in `CONFIG.toggles.adult`).
  - Cards are dealt in blocks of that size (5 or 3), each with exactly one 18+ card in a random spot, so the rate stays steady. Two 18+ cards can still sit side by side, at the end of one block and the start of the next.
  - 18+ cards never repeat. Their pool is not reshuffled: once every 18+ card at a level has been shown, that level deals normal cards only, until "Reset seen cards".
  - If a card is lined up but never shown (after a level change, say), it comes off the count, so the rate holds.
  - Turning it off reopens the section, so no 18+ card stays on screen, waits behind the top card, or can be reached with Back.
- **We go way back** (`wayBack`, short label "BFF"), for groups who have known each other a long time:
  - Nostalgic cards (`"nostalgic": true`, 162 of them: 64 / 54 / 44 across levels 1–3) are mixed in exactly like 18+ cards: 1 in every 2 cards at every level (`oneInEveryByLevel` in `CONFIG.toggles.wayBack`), in blocks of 2 with the nostalgic card in a random spot. The shuffler uses one shared "mixed-in" plan for both kinds (`MIX_KINDS` in `js/shuffler.js`).
  - The other half is whatever would normally be dealt: normal Friends cards, or Party cards (in the chosen wording) when Party mode is on. Nostalgic cards have one wording only.
  - Nostalgic cards never repeat. When a level's run out, that level carries on with normal cards until "Reset seen cards".
  - Turning it off doesn't reopen the section (`turnOffClearsVisit: false`): nostalgic cards are friendly cards, so new swipes simply stop including them.
- **Party mode:**
  - Party cards (`"party": true`) sit in their own pools, which *replace* the normal cards at the same level. If a level has no Party cards, normal cards are used.
  - Party cards show a small **PARTY** badge in the corner, and screen readers hear "Party." first.
  - Turning it on or off keeps the card on screen; the change applies from the next card.

### No repeats

- Each pool is shuffled once (Fisher–Yates) and dealt from the end, so no card repeats until its pool is used up.
- When a normal or Party pool runs out, it is reshuffled. The card you just saw is put at the bottom, so it can't come straight back.
- 18+ and nostalgic pools are the exception: they are never reshuffled, so those cards don't repeat until Reset.
- Cards seen on earlier visits (saved in localStorage) start outside their pools.

---

## 3. File map

| File | What it does | Main functions |
| --- | --- | --- |
| `index.html` | The single page: one background layer per theme (twelve), the start screen with its More area, the page screen, the card screen, the dialogs (confirm, the Large Groups setup form, the big view and the saving fallback), the screen-reader announcer and the error message. Loads `css/styles.css` and `js/app.js`, each with a release version tag, plus an import map that gives every script the same tag (see [Deploying](#10-deploying)). | — |
| `css/styles.css` | All styling. It starts with design tokens (palette, colour roles, sizes, timings), then the section theme overrides (Icebreaker, Dating, Friends, Friends Party, Dating 18+, Friends Party 18+, Large Groups, Barkada Nights and the three We go way back shades), then the components in page order. | — |
| `js/config.js` | The one `CONFIG` object: every tunable number and name in the JavaScript. See [Settings](#8-settings-you-can-change). | — |
| `js/app.js` | Entry point and coordinator. Loads data, switches screens, deals cards into the stack, handles levels, the gated switches (18+, Party mode, 18+ wording and We go way back), the More area, page addresses, the Barkada Nights gate, which cards you've rated, the big view, Save, Reset and keyboard, and saves your place. | `startApp`, `chooseSection`, `openSection`, `getCardAt`, `handleCardShown`, `changeLevel`, `handleToggleChange` |
| `js/cards.js` | The card stack on screen. Builds card elements, keeps at most 3 in the page, flies the top card off for Next, slides one back in for Back, and rebuilds the upcoming cards after a level change. | `createCardStack`, `showNext`, `showPrevious`, `refreshUpcoming` |
| `js/swipe.js` | Dragging a card with touch or mouse (pointer events). Follows the pointer on each animation frame. On release it decides swipe or snap back: past 30% of the screen width, or a fast flick in the same direction. | `attachSwipe`, `getSwipeDirection` |
| `js/shuffler.js` | The pools of questions and the dealing rules: no repeats, reshuffle when empty, 18+ only in Dating and nostalgic cards only in Friends, each mixed in at a fixed rate, Party cards only in Friends, an optional `matches` test (the Large Groups setup), returning cards that were lined up but never shown. | `createShuffler`, `dealNext`, `putBack`, `markShown`, `takeOut` |
| `js/theme.js` | Sets `data-theme` on `<body>`, colours the phone's browser bar, and fades between screens. | `applyTheme`, `changeScreenWithFade` |
| `js/dialog.js` | The reusable "are you sure?" dialog, used for the switches (the 18+ check and the Party mode, 18+ wording and We go way back screens), the Barkada Nights gate, Reset and, with one button, the Large Groups mode help. An optional heading turns the message into body text, one line per rule. | `askToConfirm`, `isDialogOpen` |
| `js/feedback.js` | A short vibration (where supported) when the card changes. | `playCardChangeFeedback` |
| `js/storage.js` | Safe read, write and clear for localStorage and sessionStorage. If storage is blocked, the app carries on without saving. | `loadSaved`, `save`, `clearSaved` |
| `js/timing.js` | Reads animation durations from CSS variables and waits for them. | `readCssDurationMs`, `wait` |
| `js/card-image.js` | Draws the card on top as a 1080 × 1350 picture with the Canvas API (no library): the theme's colours, the fonts, ink outline and hard shadow, stickers, the "Did you know?" fact with the study's name (no links), or "Card idea: …" when the card has no fact, the level flowers (in Large Groups: the instruction under the question, and the mode and time in the flowers' place) and the "Getting to Know" credit. The card text shrinks until it fits, so nothing is cut off. | `drawCardImage`, `canvasToPngBlob`, `cardImageFontsReady` |
| `js/pages.js` | The reading pages: which page an address names, loading its data file the first time it's needed, and showing the page screen. | `pageIdFromUrl`, `openPage`, `closePage` |
| `js/about.js` | Builds About the cards: each framework with its explanation, sections, rough card count and the sources its cards cite, then the sections, levels, modes and switches from CONFIG. | `buildAboutPage` |
| `js/movements.js` | Builds Support these Meaningful Movements from `data/movements.json`: the organisations by category, each with a Visit button. | `buildMovementsPage` |
| `js/page-parts.js` | The headings, text and inked panels the reading pages share. | `createHeading`, `createText`, `createPanel` |
| `js/load-json.js` | Fetches one JSON file, with a plain message if it can't. | `loadJsonFile` |
| `js/groups.js` | Large Groups: the setup form (group size, age, online, modes, the "?" help), which cards fit a setup, what a card shows about its mode (name, time, instruction), and the Think & Pop and Pair Share timers. Everything it shows comes from `CONFIG.groups`. | `loadGroupsSetup`, `openGroupsSetup`, `groupsCardMatcher`, `minutesFor`, `describeMode`, `startCardTimer`, `stopCardTimer` |
| `js/big-view.js` | The magnifier button's full-screen view of the card on top: the question as large as it fits (found by halving the font-size range), plus a Large Groups card's mode, instruction and a live copy of its timer. Arrow keys change the card behind it; a click, Close or Escape closes it. | `openBigView`, `updateBigView`, `isBigViewOpen` |
| `js/save.js` | Saves the picture on the device, never uploading it: the share sheet on iPhone and iPad ("Save Image" puts it in Photos), a normal download everywhere else, and a full-screen "Press and hold the image to save it" fallback. | `saveImage` |
| `js/debug.js` | `debugLog()`, the **only** place that writes to the console, and only with `?debug=1`. | `debugLog` |
| `data/questions.json` | Every section's cards, in one file (4,467 in all: 3,793 in Icebreaker, Dating and Friends & Teammates, 428 in Large Groups, 246 in Barkada Nights). See [The question bank](#5-the-question-bank). | — |
| `fonts/` | Self-hosted web fonts, Latin characters only: Zen Maru Gothic 500 and 700 (body and questions) and Mochiy Pop One (headings and labels), about 41 KB in all, with their licences (`OFL-*.txt`, SIL Open Font License). Nothing is loaded from Google, so no visitor data reaches a third party. | — |
| `data/sources.json` | The 38 verified sources the cards were based on (the footnote's "Card idea" link), plus `original-barkada` for Barkada Nights' original cards (no link). | — |
| `data/facts.json` | The 70 checked research findings shown as "Did you know?" in card footnotes, each with its study link. See [Fact format](#fact-format-datafactsjson). | — |
| `data/frameworks.json` | The plain-English explanations on the About the cards page, one per framework. See [Framework format](#framework-format-dataframeworksjson). | — |
| `data/movements.json` | The organisations on the Support these Meaningful Movements page. See [Movement format](#movement-format-datamovementsjson). | — |
| `scripts/validate.py` | Offline checker for the data files (cards, sources, facts, frameworks and movements). Run it after any data change. | — |
| `scripts/check_style.py` | Offline check of the look's rules: no gradients, blurs, CSS filters, blurred shadows or see-through colours, and no colour values outside the Theme tokens block in `css/styles.css`. Run it after any style change. | — |
| `scripts/check_contrast.py` | Offline WCAG AA contrast check of every colour pair in all twelve themes (neutral, Icebreaker, Dating, Dating 18+, Friends, Friends Party, Friends Party 18+, the three We go way back shades, Large Groups and Barkada Nights), read from `css/styles.css`. Run it after any colour change. | — |
| `scripts/ingest_feedback.py` | Turns the card feedback export (a CSV in `feedback/`) into `feedback/REPORT.md`, grouped by section. See [Card feedback](#card-feedback). | — |
| `docs/` | Each phase's evaluation and decisions (`PHASE5_EVALUATION.md` to `PHASE9_EVALUATION.md`), and `FEEDBACK_PROMPT.md`, the prompt for acting on card feedback. | — |
| `PROGRESS.md` | Build history: each step of the build plan, its date and commit. | — |
| `.nojekyll` | Tells GitHub Pages to serve the files as they are. | — |
| `.gitignore` | Keeps local-only files out of git: the private question review page (`REVIEW-PAGE.html`), Python's `__pycache__`, the local voice guide (`docs/VOICE_GUIDE.md`) and the feedback exports and reports (`feedback/`). | — |

### Who uses whom

```
index.html ──loads──► app.js
                        ├── config.js     (settings, read by most modules)
                        ├── shuffler.js   (which question comes next)
                        ├── cards.js ──► swipe.js   (what's on screen, and dragging)
                        ├── theme.js ──► timing.js  (colours and the fade)
                        ├── dialog.js     (confirmations)
                        ├── groups.js ──► dialog.js (Large Groups setup, modes and timers)
                        ├── load-json.js  (fetching the data files)
                        ├── pages.js ──► about.js, movements.js, page-parts.js
                        ├── big-view.js   (the magnifier's full-screen card)
                        ├── feedback.js   (vibration)
                        ├── card-image.js (the picture for Save)
                        ├── save.js       (putting it on the device)
                        ├── storage.js    (saving)
                        └── debug.js      (logging; used by every module that logs)
```

`cards.js` never talks to the shuffler. It asks `app.js` for "the card at position N", and `app.js` decides what that is. This keeps "what to show" (`app.js` and `shuffler.js`) separate from "how to show it" (`cards.js` and `swipe.js`).

---

## 4. Debugging guide

### Turn on debug logs

Add `?debug=1` to the address, open the browser's developer tools (F12, or Cmd+Option+I on a Mac), and go to the **Console** tab. Without `?debug=1` the app prints nothing.

| Log message | When | What the details mean |
| --- | --- | --- |
| `Restoring place` | Startup | The saved place: `screen`, `section`, `level`, `currentCardId`. `null` means nothing was saved. |
| `Theme applied` | Every screen change, and whenever a switch changes | `theme`: `neutral`, `icebreaker`, `dating`, `dating-adult`, `friends`, `friends-party`, `friends-party-adult`, a Friends theme ending in `-wayback`, `groups` or `barkada`. |
| `Card shown` | Every time a card settles on top | `section`, `level`, `cardId`, `party` (true for a Party mode card), and `cardsLeftInPool`: cards left to deal at this level before a reshuffle. |
| `Card passed` | Pass pressed (Friends & Teammates, Barkada Nights) | `cardId` of the card that was passed. |
| `Card saved` | Save pressed | `cardId`, `fileName` and `result`: `downloaded`, `shared`, `cancelled` (share sheet closed) or `preview` (the fallback). |
| `Share sheet closed or refused` | iPhone/iPad share sheet didn't save | `error`: `AbortError` means it was closed; anything else shows the fallback. |
| `Card stack moved` | After Next or Back finishes | `position` in this visit's history, and `cardsInPage`, which should never be more than 3. |
| `Level changed` | Go Deeper / Go Shallower | The `section` and the new `level`. |
| `Groups setup` | Start pressed on the Large Groups setup form | The setup: `size`, `age`, `online` and `modes`. |
| `Pool reshuffled` | A pool ran out | `pool` (for example `dating-2-general` or `dating-2-adult`) and how many `cards` it now holds. |
| `Toggle changed` | A gated switch changed | `toggle` (`adult`, `party`, `adultWording` or `wayBack`) and `on` (true or false). |
| `18+ rate` | Every card dealt in Dating levels 2–3 while 18+ is on | Running totals for that level: `adult` and `regular` cards dealt. They include the two cards waiting behind the top card, so they run two ahead of what you've seen. |
| `Way back mix` | Every card dealt in Friends while We go way back is on | Running totals for that level: `nostalgic` and `normal` cards dealt (normal includes Party cards in Party mode). Like `18+ rate`, they run two ahead of what you've seen. |
| `Progress reset` | After Reset is confirmed | — |
| `Could not read / save / clear saved progress` | Storage is blocked or full | The storage `key` (`keys` when clearing). The app keeps working, but won't remember your place. |

### Inspect or clear saved data

In developer tools, go to **Application** (Chrome) or **Storage** (Firefox), then **Local Storage** and **Session Storage**, and pick the site. The keys are listed in [Saved data](#7-saved-data). Delete them to start fresh, or press "Reset seen cards" on the start screen.

### Common problems

| What you see | Likely cause | What to check or do |
| --- | --- | --- |
| "Couldn't load data/questions.json. Check your connection, or open the app through a web server." | The page was opened as a file, or you're offline | Run `python3 -m http.server 8000` and use <http://localhost:8000>. |
| "Couldn't load data/questions.json. Check that the file exists." | The file is missing or misnamed (the server returned 404) | Check the file is at `data/questions.json`, with lower-case letters. |
| "Couldn't read data/questions.json. Check that it is valid JSON." | A typo in the data file, such as a missing comma or quote | Run `python3 scripts/validate.py`. It names the line. |
| "Couldn't read the questions. Check that each of these files is a list: …" | A data file is valid JSON but not a `[ … ]` list | Each file named must start with `[` and end with `]`. |
| A blank page with no message | A JavaScript error stopped startup | Open the Console (no `?debug=1` needed for errors) and read the red error with its file and line. |
| "No questions here yet. Try another level." on a card (in Large Groups: "No cards for this setup yet…") | That section and level (or that Large Groups setup) has no questions | Run `validate.py` and check the counts table. In Large Groups, tick more modes or try another age. |
| Old text or old behaviour after a change | The browser cached the old files | Hard refresh: Ctrl+Shift+R (Cmd+Shift+R on a Mac). GitHub Pages can take 1–2 minutes to update after a push. |
| 18+ questions never appear | The switch is off, you're not in Dating, the level is 1, or that level's 18+ cards are used up | 18+ questions exist only in Dating levels 2 and 3. With `?debug=1`, watch the `18+ rate` log. If `adult` stops rising, the 18+ pool is empty; "Reset seen cards" refills it. |
| The same card came back | Its pool ran out and was reshuffled | Look for `Pool reshuffled` in the log. That's expected after every card in that level has been seen. |
| A swipe doesn't register, or flies too easily | The swipe thresholds | Adjust `swipeDistanceRatio` and `flickVelocityPxPerMs` in `js/config.js`. |
| Animations feel instant | The device has "reduce motion" switched on | Expected: `css/styles.css` shortens every animation to 1 ms under `prefers-reduced-motion`. |
| No vibration | Not supported (iPhones don't support web vibration), or no tap yet | Expected. Browsers only allow vibration after the first tap on the page. |
| Colours look wrong in one section | A theme override is missing a colour role | Compare that theme's block in `css/styles.css` with the `:root` roles, then run `check_contrast.py`. |

### Where to look in the code

| Problem area | Start here |
| --- | --- |
| Which card comes next, repeats, 18+ and Party mode | `js/shuffler.js`: `dealNext`, `mainPoolKey`, `reshufflePool`; `js/app.js`: `dealOptions`, `isToggleOnHere` |
| How often 18+ or nostalgic cards appear | `js/shuffler.js`, "Mixed-in cards" section: `MIX_KINDS`, `activeMixKind`, `takeNextSlot`, `recordPlannedDeal`, `unrecordPlannedDeal` |
| What Back shows, or where a reload resumes | `js/app.js`: `getCardAt`, `forgetCardsAfter`, `openSection`, `findResumableQuestion` |
| Card animations, cards stacking up, Back/Next timing | `js/cards.js`: `showNext`, `showPrevious`, `waitForTransition` |
| Drag and flick behaviour | `js/swipe.js`: `handlePointerUp`, `getSwipeDirection` |
| Level buttons and dots | `js/app.js`: `changeLevel`, `updateLevelDisplay` |
| Saving and restoring | `js/app.js`: `savePlace`, `loadPlace`, `restorePlace`; `js/storage.js` |

---

## 5. The question bank

### Counts

| Section | Level 1 (Light) | Level 2 (Personal) | Level 3 (Deep) |
| --- | --- | --- | --- |
| Icebreaker | 382 | 332 | 332 |
| Dating | 382 | 455 (130 are 18+) | 455 (130 are 18+) |
| Friends & Teammates | 495 (215 Party, 64 nostalgic) | 485 (215 Party, 54 nostalgic) | 475 (215 Party, 44 nostalgic) |
| Barkada Nights (Kanal / Kanalers / Kanalest) | 82 | 82 | 82 |

Large Groups has no levels: 107 cards in each of its four modes (428).

That's 4,467 cards in total (3,793 in the three original sections). Each Barkada level has 49 questions and 33 dares. Each Friends level has 129 questions and 87 dares in normal play and 129 questions and 86 dares in Party mode, plus its nostalgic cards. Dating's 18+ questions are 40% of each level's 325 regular questions. With 18+ and Party mode off, every pool still has at least 200 cards. `python3 scripts/validate.py` prints the current counts.

| Level | Icebreaker | Dating | Friends & Teammates | Party mode |
| --- | --- | --- | --- | --- |
| 1 | Quirky habits, would-you-rather, favourites with a twist, hypotheticals | Gottman Love Maps: daily life, current worries, dreams, people, backstory | Favourites, would-you-rather, two truths and a lie, quick group games | Silly and harmless: funny confessions, impressions, accents, tongue-twisters, kind "most likely to" votes |
| 2 | Stories, passions, how you spend your time, small life lessons | Fondness and admiration, turning towards, gentle feedback, conflict and repair, stress; 18+ on desires, needs, boundaries and communication | Stories and personality, work and friendship styles, support; speed-friending dares | More candid: embarrassing-but-fun stories about yourself, harmless hot takes, friendly "never have I ever" |
| 3 | Values, hopes, formative moments, still fine for an early date | Shared meaning, future plans, values; 18+ on long-term intimacy | Trust and appreciation, mistakes that taught something, specific compliments | Adventurous: group performances and challenges, bold but kind honest questions |

Barkada Nights' levels: Kanal (light teasing and Pinoy life), Kanalers (podcast-style chismis and "spill the tea") and Kanalest (cheeky and green, with dares as performances the person controls). Large Groups has modes instead of levels.

Party mode safety: whenever a card mentions drinking it says "take a sip" (never "drink"), a sip penalty is one sip at most, and any sip can be water or a soft drink. Pass is always allowed. There's no drinking amounts, touching, phones, posting about others, or anything risky, and the content stays teammate-safe and never sexual. `validate.py` flags drinking words other than "take a sip".

All questions are original. The sources inspired their style and principles; nothing is copied.

### Card format (`data/questions.json`)

A list of card objects. There are two kinds of card, set by `type`:

- **question:** everyone answers it, in turn.
- **dare:** a quick table activity, done by the group or by one person for the group.

Every field in the examples is required on every card, except `fact_id`, which is optional. Large Groups cards have `mode` and `ages` instead of `level`; `text_classic` and `trend_year` appear only where the table below says.

A question:

```json
{
  "id": "date-3-0233",
  "section": "dating",
  "level": 3,
  "category": "Dreams within conflict",
  "adult": false,
  "type": "question",
  "party": false,
  "nostalgic": false,
  "text": "Which part of my dream do you find easiest to support?",
  "fact_id": "drigotas-michelangelo",
  "framework": "Gottman: Sound Relationship House",
  "source_id": "gottman-sound-relationship-house-pdf"
}
```

A dare (Friends & Teammates and Barkada Nights only):

```json
{
  "id": "fri-1-0001",
  "section": "friends",
  "level": 1,
  "category": "Warm-up",
  "adult": false,
  "type": "dare",
  "party": false,
  "nostalgic": false,
  "text": "Everyone mimes their dream job at the same time. The table guesses each one.",
  "framework": "Team: Psychological Safety",
  "source_id": "rework-team-effectiveness"
}
```

The dare example shows the Friends & Teammates format, and a card without a research fact: its footnote shows only the "Card idea" and Rate links.

| Field | Rule |
| --- | --- |
| `id` | `ice-<level>-<4 digits>` for Icebreaker, `date-<level>-<4 digits>` for Dating, `fri-<level>-<4 digits>` for Friends & Teammates, `bkd-<level>-<4 digits>` for Barkada Nights, and `grp-<mode>-<4 digits>` for Large Groups (`pop`, `pair`, `speed` or `this`). Must agree with `section` and `level` (or `mode`), and be unique. |
| `section` | `"icebreaker"`, `"dating"`, `"friends"`, `"groups"` (Large Groups) or `"barkada"` (Barkada Nights). |
| `trend_year` | Barkada Nights only, optional: the year of a trend a card leans on (e.g. `2026`), so stale cards can be found later. |
| `level` | `1`, `2` or `3`, as a number, not a string. Large Groups cards have no level. |
| `mode` | Large Groups only: `"think_pop"`, `"pair_share"`, `"speed_sharing"` or `"this_or_that"`. |
| `ages` | Large Groups only: the age bands the card suits, a list of any of `"12-15"`, `"16-18"` and `"adults"`. |
| `category` | A short topic label, such as "Quirky habits". |
| `adult` | `true` or `false`. `true` only in Dating levels 2 and 3; always `false` in every other section (Barkada Nights' gate covers 18+ for the whole section). |
| `type` | `"question"` or `"dare"`. Icebreaker, Dating and Large Groups hold only questions. |
| `party` | `true` or `false`. `true` only in Friends, for Party mode cards. |
| `nostalgic` | `true` or `false`. `true` only in Friends, for "We go way back" cards; a nostalgic card is never a Party or 18+ card. |
| `text` | A question must be open-ended (not yes/no), and everyone answers it. A dare is an instruction and must not end with "?". |
| `text_classic` | Party cards only, and only where the wording changes (75 cards). The Classic wording, shown in Party mode while "Include 18+ wording" is on: "drink"/"drinks" instead of "take a sip", without "harmless" and without the in-card "or passes" (the Pass button stays on every card). Every Party card whose `text` says sip, harmless or "or passes" must have one. Classic changes the wording, not the rules: no finishing or chugging drinks, no shots, no counting drinks, no driving. |
| `fact_id` | Optional. The research finding shown in the footnote, only where it says something about that card; leave it out otherwise. No fact may be on more than 15 cards. Must match an `id` in `data/facts.json` whose `sections` include this card's section. 18+ facts (`adult_only`) go only on 18+ cards. |
| `framework` | Must equal the `framework` of the source it cites. |
| `source_id` | Must match an `id` in `data/sources.json`. |

### Source format (`data/sources.json`)

```json
{
  "id": "gottman-love-maps",
  "name": "The Gottman Institute",
  "title": "The Sound Relationship House: Build Love Maps",
  "url": "https://www.gottman.com/blog/the-sound-relationship-house-build-love-maps/",
  "framework": "Gottman: Love Maps"
}
```

`name` is the short credit shown on the card ("Card idea: The Gottman Institute"); `title` is the page's full title. A source with `"original": true` (only `original-barkada`, for Barkada Nights) needs no `url`, and its cards say "Original card" in place of the "Card idea" link.

Only add a source after opening its URL and checking that it loads and matches its title. Never guess a URL.

### Framework format (`data/frameworks.json`)

One entry per framework, in the order the About the cards page shows them:

| Field | Rule |
| --- | --- |
| `id` | Exactly the `framework` text used in `data/sources.json` and on the cards. |
| `name` | What the page calls it. |
| `explanation` | One or two plain sentences, up to 300 characters: what it is and why it makes good questions. Say no more than the sources do. |

To change an explanation, edit it here and run `validate.py`. Card counts, sections and source links are worked out from the data, so there is nothing else to update. A source no card cites isn't shown.

### Movement format (`data/movements.json`)

One entry per organisation. While the list is empty (`[]`), the page says "Check back soon".

```json
[
  {
    "name": "Organisation name",
    "description": "One line about what they do, in our own words.",
    "url": "https://their-official-site.org/",
    "category": "Environment"
  }
]
```

| Field | Rule |
| --- | --- |
| `name` | The organisation's own name. |
| `description` | One line, under 25 words, in our own words. |
| `url` | Their official page, starting with `https://`. No tracking or referral codes. |
| `category` | One of `MOVEMENT_CATEGORIES` in `scripts/validate.py`: Environment, Community, Mental health, Education, LGBTQ+ or Animals. Add a new one there first. |

The page groups them by category, in the order the file first mentions each one. Open every link yourself before adding it, and don't add logos without permission. Then run `validate.py`.

### Fact format (`data/facts.json`)

Every card's footnote has a **Card idea** link (the source in `data/sources.json`), or "Original card" in Barkada Nights, and a **Rate** link on the right (see [Card feedback](#card-feedback)). Cards with a `fact_id` also show "Did you know?" and a short research finding, with a **Study** link to its source. A fact looks like this:

```json
{
  "id": "aron-36-questions",
  "text": "Strangers who spent 45 minutes asking each other gradually deeper questions felt closer afterwards than pairs who stuck to small talk.",
  "citation": "Aron et al., 1997",
  "title": "The Experimental Generation of Interpersonal Closeness: A Procedure and Some Preliminary Findings",
  "url": "https://doi.org/10.1177/0146167297234003",
  "evidence": "Study 1 found greater postinteraction closeness with these tasks versus comparable small-talk tasks.",
  "themes": ["closeness", "love-maps"],
  "sections": ["dating"],
  "adult_only": false
}
```

| Field | Rule |
| --- | --- |
| `id` | Unique, short, kebab-case. |
| `text` | Shown on the card. 160 characters at most. Plain words in our own phrasing, British spelling. Says only what the study found: "linked to" for correlations, the group studied ("newlyweds", "students") when it matters, no "always". |
| `citation` | Shown as the Study link: "Author et al., year", or the organisation for a web page. |
| `title` | The paper's or page's full title. |
| `url` | A page anyone can open: the PubMed page (`https://pubmed.ncbi.nlm.nih.gov/<PMID>/`) when there is one, otherwise `https://doi.org/<DOI>`, or the organisation's own page. Never an API link. |
| `evidence` | The exact words from the abstract or page that support `text`. Not shown in the app; it lets anyone re-check the fact in seconds. |
| `themes` | Topic tags, used only when choosing facts for new cards. |
| `sections` | Which sections may show it. |
| `adult_only` | `true` for facts about sex, which appear only on 18+ cards. |

How the facts were checked (November 2026):
- Each one came from the study's own abstract (through PubMed, Europe PMC or Crossref) or the research organisation's page, and was then re-checked by a second, independent reader against the raw abstract.
- Wording that made a correlation sound like cause and effect, or stretched a small or specific group to everyone, was rewritten.
- Dropped: findings that failed to replicate or are disputed (for example the "collective intelligence" study and prosocial spending), findings with a co-author under misconduct findings where the data's origin couldn't be cleared, a figure whose survey source couldn't be confirmed (Gottman's "9%"), and one from a lab with many retracted papers.
- Gottman Institute claims that come from the Institute rather than a published paper say "Gottman suggests" or "Gottman's research suggests".

A fact sits only on cards where it says something about that question, and on at most 15 cards, so it stays worth reading (Phase 6: 731 of the 3,340 cards, about 1 in 5, have one; the rest show only their source). To change a card's fact, edit its `fact_id` and run `validate.py`.

### Checking the data

```
python3 scripts/validate.py
```

It prints a counts table (total, 18+, party, nostalgic and dares for each section and level, and Large Groups cards per mode and age band), how many Party cards have Classic wording and how many cards have a fact, then flags:
- missing or wrong-type fields, and badly formed ids
- 18+ cards outside Dating levels 2 and 3, party cards outside Friends, and nostalgic cards outside Friends or marked party or 18+
- Barkada Nights cards: a source other than `original-barkada`, or `adult`, `party` or `nostalgic` set to true (the section's gate covers 18+), or a `trend_year` that isn't a year. A **Review** list (warnings only, validation still passes) shows Barkada cards using a slur, punch-down or explicit word, for a human to check.
- Large Groups cards: a level, a missing or unknown `mode` or `ages`, an id that doesn't match the mode, anything but a question, `adult`, `party` or `nostalgic` set to true, a This or That card without two or more options joined by "or", and the child-safety word list (romance, alcohol, private details, bodies, money, beliefs and loss). `mode` and `ages` on any other card are flagged too.
- Party mode safety: party cards that mention drinking other than "take a sip" (drink, chug, shot, "finish your" and similar)
- questions that open like a yes/no question, and dares that end with "?"
- sources with missing fields or a non-https `url` (an `original` source needs none), unknown `source_id`s, and a `framework` that doesn't match its source
- unknown `fact_id`s, facts used outside their `sections`, 18+ facts on cards that aren't 18+, facts with missing fields, texts over 160 characters or non-https links, facts no card uses, and facts on more than 15 cards (listed, most repeated first)
- Party cards whose fact mentions drinking
- Classic wording (`text_classic`): on a card that isn't a Party card, missing from a Party card that needs it, the same as `text`, still saying sip, harmless or "or passes", or breaking the safety floor (chug, shot, "finish your drink", "shot after shot", "count your drinks", drive and similar)
- duplicate ids (cards, sources or facts) or source URLs
- exact duplicate questions (ignoring case and punctuation)
- near-duplicates (over 80% word overlap). Large Groups cards are only compared with each other: a Groups card may echo an Icebreaker card if it suits the room.

It exits with an error if anything is wrong, so you can use it before every commit. To check a draft file instead, pass its path: `python3 scripts/validate.py path/to/draft.json` (several paths are checked together as one bank).

---

## 6. Themes and colours

### The look: Flower Field

A pastel flower field drawn in a comics/manga style (Phase 3; the plan, `PHASE3_PLAN.md`, sits next to `BUILD_PLAN.md` in the folder above this repo):

- **Solid colours only:** no gradients, blurs, glows, filters or see-through colours.
- **Ink outlines:** cards, buttons, the switch and the dialog have a 3 px outline in `--ink` (a dark leaf green, used instead of black).
- **Hard shadows:** a 4 px offset shadow with no blur, like a printed comic. A pressed button moves 2 px towards its shadow and turns its darker shade.
- **Manga details:** cards are panels with 14 px corners, the footnote is a cream caption box, DARE and PARTY are starburst stickers, and the level indicator is three small flowers. The next card springs up to the top with a slight overshoot as the top card leaves (no extra pop: an earlier separate pop animation fought the spring and made the card jump).
- **Short cards:** each card is a CSS size container (`container: card / size`). When a card is under 480 px tall (small phones such as a 375 × 667 screen), the stickers, text, gaps and footnote tighten so nothing spills out. On Party questions the text starts below the PARTY sticker. Checked with the longest card and fact pairs at 375 × 667, 375 × 812 and 820 × 1180.
- **Card toolbar:** the row above the card is exactly as wide as the card. If the switch and the level controls don't fit on one line with full words, `fitCardToolbar()` in `js/app.js` adds `.is-compact`: the switch shows its `shortLabel` ("18+", "Party", "BFF") and the level buttons show − and +, while screen readers still hear the full words. If even that doesn't fit (three switches on a phone), it also adds `.is-stacked`: the switches take their own row and the level sits below on the right. The card's height shrinks to the space left (`flex: 0 1 var(--card-max-height)`), so projector-like screens (1280 × 720, 1024 × 600) keep the whole card and its controls on screen. Every button is at least 44 px tall.
- **Fonts:** Zen Maru Gothic (500 and 700) for questions and body text, Mochiy Pop One for headings, section buttons and stickers. Both are self-hosted in `fonts/`.
- **Text is always `--ink`**, never a pastel on a pastel.

### Theme tokens

Every colour, outline, shadow, radius and timing lives in one **Theme tokens** block at the top of `css/styles.css`, between the `THEME TOKENS: START` and `THEME TOKENS: END` markers. Section themes only reassign `--color-*` roles.

**Palette.** Hex values marked * were nudged lighter than the plan's samples so that ink text on them meets WCAG AA.

| Token | Hex | Used for |
| --- | --- | --- |
| `--ink` | #34402A | All text, outlines, hard shadows, the switch knob |
| `--paper` | #FFF9EC | Card faces, normal buttons, empty level flowers |
| `--cream` | #FBF1DA | Start-screen page, caption boxes, pressed normal buttons |
| `--leaf` | #A0B77F * | Icebreaker buttons (plan: #7E9A57) |
| `--leaf-light` | #C3D49A | Icebreaker page |
| `--periwinkle` | #94A7DD * | Icebreaker accent (plan: #8FA3DC) |
| `--coral` | #F09D96 * | Dating buttons (plan: #EE8E86) |
| `--peach-pink` | #F8C4B4 | Dating page, error box |
| `--rose` | #DC9693 * | Dating accent: 18+ sticker and ring, switch (plan: #C95F5A) |
| `--butter` | #F6CF5C | Friends buttons, start-screen primary buttons |
| `--butter-light` | #FBE4A0 | Friends page |
| `--apricot` | #F2A262 | Friends accent (DARE sticker, switch); Party mode page |
| `--pollen` | #E8AD29 | Reached level flowers; Party mode accent (stickers, switch) |
| `--tangerine` | #E8963F | Party mode with 18+ wording: page |
| `--lavender-light`, `--lavender`, `--lavender-shade`, `--mauve` | #E4D8F0, #C8B4E3, #BCA4DC, #CC9AC2 | Large Groups: page, buttons, pressed buttons, accent (ink text 8.0, 5.8, 5.0 and 4.7 to 1) |
| `--teal-light`, `--teal`, `--teal-shade`, `--hot-pink` | #BFE6DE, #86CFC1, #76C6B6, #EE93C4 | Barkada Nights ("Sari-sari"): page, buttons, pressed buttons, accent (ink text 8.2, 6.1, 5.5 and 5.0 to 1) |
| `--sepia-butter`, `--sepia-apricot`, `--sepia-tangerine` | #E3C98C, #DBAA86, #DD9757 | We go way back: the "old photo" shade of each Friends page (ink text 6.8, 5.3 and 4.5 to 1) |
| `--leaf-shade`, `--coral-shade`, `--butter-shade` | #95AF71, #ED8B82, #F3C12C | Pressed primary buttons (Party mode uses butter). Each is as dark as it can be while ink text still meets AA |

**Roles** (`--color-*`) say what each colour is for: `page`, `text`, `card-background`, `outline`, `shadow`, `button-background` / `-pressed`, `button-primary-background` / `-pressed`, `accent`, `level-dot-filled`, `switch-off` / `-on` / `-knob`, `focus-ring`, `dialog-backdrop`, `caption-background`, `error-background` / `-text`.

**Ink style tokens:** `--outline-width` (3px), `--outline-width-thin` (2px), `--shadow-hard` (4px 4px 0), `--shadow-hard-pressed` (2px 2px 0), `--press-distance` (2px), `--radius-panel` (14px), `--starburst-shape`, `--flower-size`.

### Section themes

| Theme | Page | Primary buttons | Accent |
| --- | --- | --- | --- |
| Neutral (start screen) | `--cream` | each section button in its section's colour | `--pollen` |
| Icebreaker | `--leaf-light` | `--leaf` | `--periwinkle` |
| Dating | `--peach-pink` | `--coral` | `--rose`: 18+ cards get a rose "18+" sticker and a rose ring inside the ink outline |
| Dating, 18+ | `--rose` | `--coral` | `--rose` |
| Friends | `--butter-light` | `--butter` | `--apricot` |
| Friends, Party mode | `--apricot` | `--butter` | `--pollen`: a starburst PARTY sticker |
| Friends, Party mode + 18+ wording | `--tangerine` | `--butter` | `--pollen` |
| Friends, We go way back | `--sepia-butter` | `--butter` | `--apricot` |
| Friends, Party mode + We go way back | `--sepia-apricot` | `--butter` | `--pollen` |
| Friends, Party mode + 18+ wording + We go way back | `--sepia-tangerine` | `--butter` | `--pollen` |
| Large Groups | `--lavender-light` | `--lavender` | `--mauve` |
| Barkada Nights | `--teal-light` | `--teal` | `--hot-pink` |

Each switch has a theme of its own while it's on (`themeWhenOn` in `CONFIG.toggles`): `dating-adult` (rose), `friends-party` (apricot) and `friends-party-adult` (tangerine). Switching section fades the content out, swaps the theme while nothing is visible, then fades it back in, while the solid page colour cross-fades over 200 ms. Only opacity and transform ever animate.

### Checks after any style change

```
python3 scripts/check_style.py
python3 scripts/check_contrast.py
```

- `check_style.py` fails on any gradient, blur, filter, blurred shadow, see-through colour, or colour value outside the tokens block. It also checks the release version tags in `index.html` (see [Deploying](#10-deploying)).
- `check_contrast.py` checks every text and control pair in all twelve themes against WCAG AA: 4.5:1 for text, 3:1 for outlines, the switch knob and the focus ring.

---

## 7. Saved data

Everything stays in the browser on the device. The app sends nothing; Rate is a plain link to a Google Form, and only what someone types into that form reaches the owner's Sheet.

| Key | Where | What it holds | Cleared by |
| --- | --- | --- | --- |
| `getting-to-know.seen-ids` | localStorage | A list of card ids already shown | "Reset seen cards" |
| `getting-to-know.place` | localStorage | `{screen, section, level, currentCardId}`: where you were | "Reset seen cards" |
| `getting-to-know.include-adult` | sessionStorage | `true` if the 18+ switch is on | Closing the tab |
| `getting-to-know.party-mode` | sessionStorage | `true` if Party mode is on | Closing the tab |
| `getting-to-know.adult-wording` | sessionStorage | `true` if 18+ wording is on (only while Party mode is on) | Closing the tab, or turning Party mode off |
| `getting-to-know.way-back` | sessionStorage | `true` if We go way back is on | Closing the tab |
| `getting-to-know.rated-ids` | localStorage | Card ids you've tapped Rate on (for the ✓ Rated tick). The answers themselves go to Google Forms, not the app. | Clearing site data |
| `getting-to-know.groups-setup` | sessionStorage | The Large Groups setup: `size`, `age`, `online` and the ticked `modes` | Closing the tab |
| `getting-to-know.barkada-gate` | sessionStorage | `true` once the Barkada Nights 18+ gate is confirmed | Closing the tab |

The keys keep the original "getting-to-know" prefix. Renaming them would make returning visitors lose their place.

If saved data is unreadable (edited by hand, or from an old version), `loadPlace` ignores it and the app starts fresh.

---

## 8. Settings you can change

**`js/config.js`** holds every number and name the JavaScript uses:

| Setting | Default | Meaning |
| --- | --- | --- |
| `questionFileUrls`, `sourcesUrl`, `factsUrl` | `data/…json` | Where the data files are. Every card file in the list is merged into one bank. |
| `sections` | Large Groups, Barkada Nights, Icebreaker, Friends & Teammates, Dating | One entry per section: `name`, `hint` (the line under the name), `hasPassButton` and `toggles` (its switches, left to right), plus optional `usesLevels`, `setupForm`, `emptyText`, `levelNames`, `gate` (a once-per-tab confirm before it opens), `imageCredit` and `dareWho`. Adding a section starts here. |
| `startScreenRows` | `[['icebreaker', 'groups'], ['friends'], ['dating']]` | The homepage's rows of section buttons, top to bottom; a row of two splits into equal halves. |
| `moreItems`, `moreLabels` | Barkada Nights, `about`, `support`; More, the intro line | The More area's items, top to bottom (each a `section` or a `page`), and the button's and intro's words. Promoting a section means moving its id into `startScreenRows`. |
| `pages` | `about`, `support` | The reading pages. The key is the page's address (`#about`). `title`, `hint` (the line in the More area), `dataUrl` (its data file) and `emptyText` (shown while the page has no content). `support` also holds the note above the organisations and the Visit button's words. `about` also holds the words on that page that come from nowhere else (headings, notes and the buttons). Each section's, switch's and level's own description is its `about` line (`levelAbout` for levels). |
| `groups` | see `js/config.js` | Large Groups: the setup form's defaults, sizes, age bands and labels, the four modes (name, instruction, help, online line, minutes per group size) and the Think & Pop and Pair Share timers. |
| `feedback` | the form's prefill link | The Rate link on every card: `formUrl` (the Google Form prefill link, with `cardIdPlaceholder` where the card id goes; empty hides the link everywhere), its words on screen and for screen readers, and the localStorage key for the tick. |
| `longCardTextCharacters` | 110 | Card text longer than this is set a little smaller (`.card__question--long`) so it fits with the footnote. |
| `cardLabels` | Dare, Whole table, Pass, Party, 18+, Did you know?, Study, Card idea, Original card | Words shown on cards and in their footnotes. |
| `levelNames` | Light, Personal, Deep | Level names shown with the flowers, unless a section has its own `levelNames` (Barkada Nights). |
| `lowestLevel`, `deepestLevel` | 1, 3 | Level limits. |
| `toggles` | adult, party, adultWording, wayBack | The gated switches: label, short label for the compact toolbar (`shortLabel`), which card field they gate (`cardFlag`), sessionStorage key, the confirm dialog's heading, message and button, whether turning off reopens the section, `themeWhenOn` (the theme used while it's on) or `themeModifier` (We go way back's `wayback`), and, for 18+ wording, `requires: 'party'`. |
| `toggles.wayBack.oneInEveryByLevel` | `{ 1: 2, 2: 2, 3: 2 }` | The nostalgic mix: 1 in every 2 cards at every level while We go way back is on. |
| `toggles.adult.oneInEveryByLevel` | `{ 2: 5, 3: 3 }` | The fixed 18+ rate per level: 1 in every 5 cards at Level 2, 1 in every 3 at Level 3. Levels not listed get no 18+ cards. |
| `storageKeys` | see [Saved data](#7-saved-data) | Names of the saved progress values in localStorage (seen cards and your place). The other keys sit with what they store: each toggle, the section gate, `feedback` and `groups`. |
| `maxCardsInPage` | 3 | Cards in the page at once. The CSS styles one `data-depth` per card, so change both together. |
| `swipeDistanceRatio` | 0.3 | A drag past this share of the screen width counts as a swipe. |
| `flickVelocityPxPerMs` | 0.5 | A release faster than this counts as a flick, even if it's short. |
| `velocitySampleWindowMs` | 100 | How far back to look when measuring release speed. |
| `dragRotationDegreesPerPixel` | 0.05 | How much a card tilts while dragged. |
| `transitionSafetyMarginMs` | 50 | Extra wait in case the browser never reports an animation's end. |
| `vibrationMs` | 12 | Length of the vibration. |
| `cardImage` | 1080 × 1350, scale 2, credit "Getting to Know" | The Save picture: size, image pixels per CSS pixel (for outlines and stickers), the credit, the file name start (`getting-to-know-friends-L2.png`) and the card text's largest and smallest size and the step it shrinks by. |
| `bigView` | 0.12, 24 px, "Show bigger", "Close" | The magnifier's full-screen view: the largest question size as a share of the screen, the smallest, and the button words. |
| `saveLabels`, `toastMs` | "Card saved", "Press and hold the image to save it", 2000 | The words after saving and in the fallback, and how long "Card saved" shows. |

**`css/styles.css`** (the top `:root` block) holds every colour, size and timing, including animation durations such as `--duration-fly` and `--duration-settle`. Durations live in CSS so the reduced-motion rule can shorten them all in one place, and `js/timing.js` reads them from there.

---

## 9. Common changes, step by step

**Add or edit questions**
1. Edit `data/questions.json`. For a new question, use the next free number in its section and level, for example `ice-2-0301`.
2. Run `python3 scripts/validate.py` and fix anything it lists.
3. Refresh the app (hard refresh if needed). Use "Reset seen cards" if you want to see new cards sooner.

**Add a fact**
1. Read the study's abstract (PubMed or the journal page) and copy the sentence that supports the finding into `evidence`.
2. Write `text` in your own words, saying no more than the study found. Link the PubMed page if it has one, otherwise the DOI.
3. Add it to `data/facts.json`, point at least one card's `fact_id` to it, and run `validate.py`.

**Add a source**
1. Open the URL and check that it loads and matches its title.
2. Add it to `data/sources.json` with a unique `id`, a short `name` and the right `framework`.
3. Point questions to it with `source_id`, using the same `framework`. Run `validate.py`.

**Change a framework's explanation (About the cards)**
Edit its `explanation` in `data/frameworks.json` and run `validate.py`. A source with a new framework needs a new entry there first. See [Framework format](#framework-format-dataframeworksjson).

**Add an organisation (Support these Meaningful Movements)**
1. Open its link and check that it loads and is the organisation's official page.
2. Add it to `data/movements.json`. See [Movement format](#movement-format-datamovementsjson).
3. Run `validate.py`.

**Change a colour**
1. Change the palette value or role in `css/styles.css`.
2. Run `python3 scripts/check_contrast.py`. Every line must say PASS.

**Add a section**
1. Add an entry to `CONFIG.sections` in `js/config.js`. Its key is the section id used in the data (for example `"family"`). Give it an `about` line too, for the About the cards page. Then add the id to `CONFIG.startScreenRows` (or `CONFIG.moreItems`), or it gets no button.
2. Add its id prefix, name and level names to `SECTIONS` in `scripts/ingest_feedback.py`, and add the id and its id prefix to `SECTION_ID_PREFIX` in `scripts/validate.py`, and to `LEVELLED_SECTIONS` if it has levels (so the counts table shows it).
3. Give it a theme: a `[data-theme="family"]` block of colour roles in `css/styles.css`, a background layer `<div class="theme-backdrop" data-theme="family">` in `index.html`, and a matching line in the `body[data-theme=…] .theme-backdrop[…]` list in the CSS. Add `"family"` to `THEMES` in `scripts/check_contrast.py` and run it.
4. Add its cards and run `validate.py`.

<a id="card-feedback"></a>
**Act on card feedback**

Every card in every section has a **★ Rate** link in its footnote. It opens one Google Form in a new tab with the card id filled in, and shows "✓ Rated" on that device afterwards. It never appears in saved pictures.

Ratings land in the Google Sheet behind the form (Card ID, stars 1–5, Keep it / Tweak it / Drop it, comment).
1. In the Sheet, File → Download → Comma-separated values (.csv). Save it in `feedback/` in the repo.
2. Run `python3 scripts/ingest_feedback.py`. It reads the newest CSV there and writes `feedback/REPORT.md`: average stars per section, ids not in the bank, then for each section its average per level (or Large Groups mode), flags (under 3 stars or mostly "Drop it" once a card has 3+ ratings) and a worst-first table with the comments. Sections come from the card id's first part (`ice-`, `date-`, `fri-`, `grp-`, `bkd-`). Columns are found by keywords in their titles, or by their order if no title matches, so rewording the form's questions doesn't break it.
3. Paste `docs/FEEDBACK_PROMPT.md` into a new Claude Code session to get a table of proposed keeps, rewrites and removals that follow each section's own rules; approve rows before anything changes.

**Privacy:** the repo and site are public. `feedback/` is git-ignored: never commit it, and never copy comments outside it. Check `git status` shows nothing from `feedback/` before every commit.

**Change the title or subtitle**
Edit the `<h1>` and the `start-screen__subtitle` paragraph in `index.html`. Also change `<title>` (the browser tab).

---

## 10. Deploying

The site is served by GitHub Pages from the `main` branch, root folder.

1. Run `python3 scripts/validate.py`, `python3 scripts/check_style.py` and `python3 scripts/check_contrast.py`.
2. **Bump the release version.** In `index.html`, replace every `v=…` value (the stylesheet, the import map and the app script; currently `2026-12-25.4`) with a new one, such as today's date. GitHub Pages lets browsers keep files for up to 10 minutes; a new tag makes phones fetch the new CSS and JavaScript straight away instead of mixing old and new files. `check_style.py` fails if the tags don't all match or a file in `js/` is missing from the import map. The data files don't need this: the app asks the server for fresh copies on every load.
3. Commit and push to `main`.
4. Wait 1–2 minutes, then refresh <https://lilwheel.github.io/get-to-know/>.

If the site doesn't update, open the repo's **Actions** tab on GitHub and check the "pages build and deployment" run for errors.

---

## 11. Code conventions

- **Plain tools:** HTML, CSS and vanilla JavaScript ES modules. No frameworks, npm packages or build step. Python is used only for offline helper scripts in `scripts/`.
- **Readable first:**
  - Descriptive names, a labelled section header in every file, and a one-line comment above every function saying what it does and why.
  - Functions stay short (about 30 lines or fewer) and do one thing.
- **Indentation:** 2 spaces in HTML, CSS and JavaScript. The Python scripts use 4 spaces, the Python standard (PEP 8).
- **No magic numbers:** every colour, size and timing is a CSS variable or a `CONFIG` value.
- **One Theme tokens block:** every colour value in `css/styles.css` sits between the `THEME TOKENS: START` and `THEME TOKENS: END` markers. Section themes only point roles at those tokens. `python3 scripts/check_style.py` enforces it.
- **No console output** except through `debugLog()`.
- **Performance:**
  - Data loads once and is indexed by pool, so a swipe never scans the whole bank.
  - At most 3 cards are in the page.
  - Only `transform` and `opacity` animate.
  - Dragging uses `requestAnimationFrame` and passive listeners.
  - `prefers-reduced-motion` is respected.
- **Accessibility:**
  - Real buttons and a real checkbox for the switch, and visible focus rings.
  - Cards behind the top one are `inert`.
  - Each new question is announced to screen readers through `#card-announcer`.
- **History:** `PROGRESS.md` records each build step with its commit.
