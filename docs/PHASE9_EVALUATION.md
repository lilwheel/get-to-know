# Phase 9 evaluation (P9-0, 2026-12-25)

Feedback in every section, the More area, About the cards, Support these Meaningful Movements. No code was changed in this step. Mock-ups were made in the browser only.

## Plan names and what the app calls them

| Plan | App today |
| --- | --- |
| Big Groups | Large Groups |
| Share, in the button row | Save (floppy disk) and Show bigger, both in the header. There is no Share button. |
| Drink wording | "Include 18+ wording" |
| `dat-` ids | `date-` ids |
| `FEEDBACK_FORM_PREFILL_URL` | `CONFIG.feedback.formUrl` |
| "why" line | "Did you know?" (the research fact) |

The app's names are used below.

## 1. Card controls today

Every section has Home, title, Show bigger and Save in the header, and Back and Next under the card. The row above the card differs. Measured with the longest card in each section or mode; "free" is the unused height inside the card.

| Section | Above the card | 375 × 667 | 820 × 1180 | 1280 × 720 | 1024 × 600 |
| --- | --- | --- | --- | --- | --- |
| Icebreaker | Level | full words, 217 px free | full, 250 | full, 293 | full, 173 |
| Dating | 18+ switch, level | short labels, 217 | short, 227 | short, 293 | short, 173 |
| Friends | 3 switches, level | **two rows, 8** | short, 64 | short, 115 | **short, 0** |
| Friends, Party on | same | **two rows, 24** | short, 27 | short, 130 | **short, 10** |
| Large Groups (4 modes) | Gear, mode chip | full, 163 to 218 | full, 189 to 271 | full, 105 to 246 | full, 69 to 150 |
| Barkada Nights | Rate this, level | short, 258 | full, 254 | full, 300 | full, 180 |

- The toolbar never overflows. Friends is the only crowded section, so nothing should be added to its toolbar.
- Long Friends dares are already slightly tight: across all 1,455 Friends cards, 1 dare at 375 × 667 and 8 at 1024 × 600 push the footnote into the card's bottom padding (by 13 px at most). Nothing is cut off.

## 2. The Rate link

**Recommended layout:** the study and card-idea links stay centred on the left of the footnote's last row. "★ Rate" has its own space on the right.

- It becomes "✓ Rated" after a tap (both measured).
- The tap area is 44 × 44 px but overlaps the box's padding, so a one-line footnote grows by about 1 px.
- Putting Rate in the same wrapping line as the other links was also tried and rejected: it often landed on a line by itself and its tap area overlapped another link.

**Tweaks needed**

1. On short cards, tighten the gaps slightly (links to Rate, fact to links, under Pass). With this, squeezed Friends dares drop from 9 today to 6 (all at 1024 × 600), and from 13 px to 5 px at worst.
2. Barkada Nights cards have no footnote, by an earlier decision. They need a slim footnote box for Rate. Rate stays on the right there too: centred, its tap area would touch Pass. Suggested text on the left: "Original card".
3. The link is built with each card (`js/cards.js`), so it moves with the card. The cards behind are already inert.
4. Save pictures are drawn from the card's data (`js/card-image.js`), so Rate can't appear in them. The big view doesn't show the footnote either.
5. The "no cards" card gets no Rate link.

## 3. More area, addresses and pages

- The area is a small rename plus two more items: `beta*` becomes `more*` in `CONFIG`, `index.html`, `js/app.js` and the CSS. Barkada Nights keeps its Beta sticker. The two pages use quieter, neutral buttons, so they don't look like card sections.
- Closed, the homepage row reads "Reset seen cards · More ▾": same height as now.
- There are two screens today (start and cards) and no address handling. A new `js/pages.js` would show a page for `#about` or `#support`, with a normal browser history entry, so Back works on phones.
- An address wins over the saved place at startup, so a shared link opens the page. The saved place is kept.
- Back to the homepage reopens More, so you return to where you were.
- An unknown address opens the app as usual.
- The pages scroll inside the app box, like the open Beta area, because the page itself is locked for card dragging.
- The data for both pages loads when a page opens, so card startup stays as fast as now.

## 4. Is sources.json ready for the About page?

- All 39 sources have a name, title and framework. All have a URL except `original-barkada`, as intended. There are 14 frameworks, all needing an explanation in `data/frameworks.json`.
- Links checked: 34 of 38 load. Four refuse automated checks (One Love, TeamBuilding.com, The Liberators on Medium, Group Dynamix) and need opening by hand.
- Missing or awkward:
  - **Three sources are used by no card:** `rascl-fast-friends`, `ls-1-2-4-all`, `ls-engagement-study`.
  - **Two Gottman frameworks have a weak source.** "Sound Relationship House" (409 cards) links to a Love Maps question sheet on another site. "Fondness and Admiration" (146 cards) links to a therapy practice's page titled "Build Love Maps". A reader would notice the mismatch.
  - **"General" (1,594 cards) isn't a framework.** It's eight lists of icebreakers and first-date questions, and needs a clearer display name.
- The 70 research facts have their own study links in `data/facts.json`. The plan doesn't mention them.

## 5. Order of work

Keep the plan's order, P9-1 to P9-6. No steps need merging. Effort is saved by:

- building one page template in P9-1 (address, Back, neutral panels) that both pages fill later;
- doing all the footnote CSS in P9-2 in one pass;
- counting cards per framework in the browser from the loaded bank, so the numbers never go stale;
- reusing the validator's source checks for the two new data files.

Files touched: P9-1 `config.js`, `app.js`, `index.html`, `styles.css`, new `pages.js`. P9-2 `cards.js`, `app.js`, `config.js`, `styles.css`, `ingest_feedback.py`, `FEEDBACK_PROMPT.md`. P9-3 and P9-4 `pages.js`, two data files, `validate.py`.

## 6. Risks

- **Mixed ratings.** Old answers to "How fun was this card?" and new ones to "How good was this card?" will be averaged together. Only a concern if there are many Barkada ratings already.
- **"Questions are original unless stated."** A few well-known lines from the 36 Questions were searched for and none is in the bank, but the full bank hasn't been compared with every source. Worth a proper check in P9-3 before the page says so.
- **Two names.** The page title says "Question Cards", while the closing note and the Save pictures say "Getting to Know".

## 7. Questions for the owner

1. Is the Rate layout approved, including the slim footnote on Barkada Nights cards?
2. Should the three unused sources be left off the About page? Suggested: yes, since the page says where the questions come from.
3. Should better sources be found for the two Gottman frameworks in P9-3? Suggested: yes, from gottman.com.
4. Should the About page mention the research facts? Suggested: one sentence, without listing 70 studies.
5. Which name should the pages use? Suggested: "Getting to Know", as in the plan.
6. The list of organisations is needed by P9-4.

## P9-3: are the cards original?

Every card except Barkada Nights (4,221) was compared with the text of the sources by word overlap. Four pages couldn't be read automatically: One Love, TeamBuilding.com, Group Dynamix and one unused source.

- 18 cards are close to a line in a source (80% or more of the words). Nothing else is.
- 6 are everyday This or That pairs ("Beach or mountains?", "Cats or dogs?"), and 1 (`fri-3-0306`) asks something different.
- 11 were worth rewording. The first three matched word for word. The owner approved these rewrites, and decided the page makes no claim that every question is original:

| Card | Before | Now |
| --- | --- | --- |
| `ice-1-0087` | What was the highlight of your week so far? | Which moment from this week would you happily live again? |
| `fri-2-0060` | What's something that always makes you laugh, no matter what? | What can make you laugh even on a terrible day? |
| `grp-pair-0036` | What's the most useful thing you own? | Which thing you own earns its place every single day? |
| `fri-2-0021` | What's a risk you took that paid off? | When did a gamble turn out better than you'd hoped? |
| `grp-pair-0034` | What's something you've changed your mind about? | What were you once sure about that you now see differently? |
| `grp-pair-0069` | What's a fun fact about you that most people here don't know? | What would surprise most people in this room about you? |
| `date-1-0229` | What kind of music have you been listening to while you work? | What music do you play in the background to get through a working day? |
| `ice-2-0242` | What's the most unexpected thing on your bucket list? | What's on your bucket list that would surprise the people who know you? |
| `fri-3-0226` | What's the most ambitious thing on your bucket list? | Which dream of yours feels almost too big to say out loud? |
| `fri-3-0374` | What's the most spontaneous thing you've ever done with friends? | When did you and your friends last drop everything and just go? |
| `grp-pair-0005` | What's the best advice anyone has ever given you? | Which piece of advice do you still use today, and who gave it to you? |

## P9-5: accessibility and layout

- **Layout:** Rate in all 12 section and mode states, the open More area and both pages, at 375 × 667, 820 × 1180, 1280 × 720 and 1024 × 600. No overflow, no overlaps, every link and button on them at least 44 px tall.
- **Keyboard:** home, More, both pages and Back, the Barkada Nights prompt, and Rate all work with Tab, Shift+Tab and Enter. Every control shows a focus ring. A page's title takes the focus when it opens, and going back returns to the link you used.
- **Screen readers:** checked by the names and headings the browser exposes, not with a real screen reader. Rate says "Rate this card (opens a Google Form in a new tab)".
- **Reduced motion:** every animation drops to 1 ms and More opens without smooth scrolling.
- **Contrast:** text on the new pages is at least 9.7:1, and all twelve themes pass AA.
- **Known limit, from before Phase 9:** at 320 × 568 (a first-generation iPhone SE) the longest Friends cards don't fit. That size isn't one of the four.
- **Not tested:** a real phone, a real screen reader, and scrolling the pages with Page Down or the arrow keys (the test browser doesn't scroll by key).
