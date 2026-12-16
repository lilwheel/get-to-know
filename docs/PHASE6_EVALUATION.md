# Phase 6 evaluation: We go way back, and leaner footnotes

Working summary for Phase 6. Later steps refer to this instead of re-reading whole files.

Plan names vs the app: the plan's "Drink wording" switch is the app's **18+ wording** switch, "Share" is the **Save** button, and the "why" line is the **"Did you know?" research fact** (see section 2).

## 1. How things work today, and what each change touches

**Data** (`data/questions.json`, 3,340 cards). Every card has `id, section, level, category, adult, type, party, text, fact_id, framework, source_id`; 69 Party cards also have `text_classic`. `fact_id` points into `data/facts.json` (63 checked research findings, each with its own study link). `source_id` points into `data/sources.json` (24 "Card idea" pages).

Friends & Teammates today: 600 normal cards and 600 Party cards, 200 of each per level, split 120 questions and 80 dares.

**Footnote** (`js/cards.js` `createFootnoteElement`, line 144). It shows "Did you know?" plus the fact, then two links: "Study: …" (the fact's paper) and "Card idea: …" (the source). It already skips the fact paragraph and the Study link when a card has no fact, so a source-only footnote mostly works today. Only the spacing needs checking.

**Save image** (`js/card-image.js` `drawFootnote`, line 261). It already returns early when there is no fact. A card without one would show no narration box, and so no source credit. That needs a small decision (question 4).

**Shuffler** (`js/shuffler.js`). It keeps one pool per section, level and kind: `general`, `party` or `adult`. Party mode swaps the main pool from general to party. The 18+ rate deals in blocks (CONFIG `oneInEveryByLevel`) with exactly one 18+ card in a random spot per block. When the 18+ pool runs out it falls back to normal cards until Reset. Normal pools reshuffle when they run out.

**Toggles** (`js/config.js`, `js/app.js`). Each section lists `toggles`. A toggle has `cardFlag`, `requires`, `themeWhenOn` (the last switch that is on wins), a confirm dialog with an optional heading, and sessionStorage. The switches are built from `#switch-template`.

**Files each change touches**

| File | Footnotes | We go way back |
| --- | --- | --- |
| `data/questions.json` | remove most `fact_id`s | `nostalgic` on every card, +~150 cards |
| `data/sources.json` | – | 2–3 new sources |
| `data/facts.json` | – | maybe 1 nostalgia study |
| `scripts/validate.py` | fact optional, repeat cap | nostalgic rules |
| `js/cards.js` | source-only spacing | – |
| `js/card-image.js` | source-only image | – |
| `css/styles.css` | footnote balance | toolbar on narrow screens, maybe a theme |
| `js/shuffler.js` | – | nostalgic pool and mix |
| `js/config.js`, `js/app.js` | – | the toggle, dialog and debug counts |
| README, PROGRESS | both | both |

## 2. Footnote audit

**The plan's premise has moved on.** The generic "why" lines ("Builds Love Maps" and so on) were already removed after Phase 3. Each one was replaced by a "Did you know?" finding from a checked study. Every card has one, and each finding is specific and true.

The problem the plan describes is still real, though. There are only 63 findings across 3,340 cards, so the same lines repeat constantly:

- **Cards with a "why" line:** 3,340 (100%)
- **Distinct lines:** 63
- **Typical repeat:** the median fact sits on 40 cards. 60 of the 63 facts are on more than 5 cards. Only three are on 5 or fewer (3 cards each).

**20 most repeated**

| Cards | Fact | Study |
| --- | --- | --- |
| 171 | Laughing first makes people's disclosures seem more intimate | Gray et al., 2015 |
| 130 | People spend 30–40% of their speech on themselves | Tamir & Mitchell, 2012 |
| 127 | Strangers care more about what you share than you expect | Kardas et al., 2022 |
| 126 | Curious people feel close even in small talk | Kashdan et al., 2011 |
| 125 | Writing about a value brings out love and connection | Crocker et al., 2008 |
| 124 | Talking about yourself lights up reward areas | Tamir & Mitchell, 2012 |
| 117 | Couples who know each other's inner worlds cope better | Gottman Institute |
| 112 | Couples who talk openly about sex are more satisfied | Mallory, 2022 |
| 111 | People who share more are liked more | Collins & Miller, 1994 |
| 111 | How couples talk about intimacy beats how often | Mallory, 2022 |
| 104 | People learn more from conversations than they expect | Atir et al., 2022 |
| 101 | Asking follow-up questions makes you more liked | Huang et al., 2017 |
| 97 | 45 minutes of deeper questions brought strangers closer | Aron et al., 1997 |
| 95 | Backing each other's hopes keeps couples together | Drigotas et al., 1999 |
| 89 | More hours together, especially fun ones, make closer friends | Hall, 2018 |
| 77 | Deep talk with strangers is less awkward than predicted | Kardas et al., 2022 |
| 77 | Lasting newlyweds turned toward bids 86% of the time | Gottman Institute |
| 77 | How newlyweds tell their story predicted divorce | Carrère et al., 2000 |
| 77 | Laughing together raised pain tolerance | Dunbar et al., 2012 |
| 75 | 20 minutes of improv made people more upbeat | Felsman et al., 2020 |

**Estimate under the rule** (keep a fact only where it says something about that card; no fact on more than 5 cards):

| Outcome | Cards | How |
| --- | --- | --- |
| Keep | ~300 | the best 5 (or fewer) cards per fact: at most 60 × 5 + 3 × 3 = 309 |
| Rewrite | ~0–30 | facts are study findings, so a "rewrite" can only mean moving a card to a better existing fact (the audit just re-matched 1,310), or adding newly checked studies. No invented lines. |
| Remove | ~3,030 | the fact goes; the card keeps its "Card idea" source link |

So about 9% of cards would carry a finding, and the rest would show only the source. Question 1 below asks whether that's the balance you want.

**10 likely keeps**: the fact speaks to that exact card.
1. fri-2-0266 "most out-of-control laughing fit" → laughing together raised pain tolerance
2. fri-2-0390 "confess your most embarrassing ringtone" → people who look embarrassed are trusted more
3. date-3-0196 "if intimacy stops for a while because of illness" → understanding when a partner isn't in the mood
4. date-3-0378 "an intimate goal for the year ahead" → couples who talk openly about sex are more satisfied
5. fri-3-0099 "tell the person opposite one thing you'd like them to remember" → compliments land better than givers expect
6. fri-3-0210 "a fear you'd like to face, and how this table could help" → people underestimate how often others say yes to helping
7. ice-3-0191 "what you've been given that you hope to give others" → thank-yous land better than expected
8. date-1-0337 "which family recipe should I try?" → knowing each other's inner worlds
9. fri-1-0315 "most ridiculous thing you've done for a free sample" → laughing first makes disclosures feel closer
10. date-3-0371 "intimate habits we never lose" → how couples talk about intimacy beats how often

**10 likely removals**: true, but nothing to do with the question.
1. ice-1-0151 "weirdest harmless pet peeve" → talking about yourself lights up reward areas
2. ice-1-0327 "favourite thing at a fair or festival" → people underestimate how much they're liked
3. fri-3-0323 "dream festival line-up" → people who share more are liked more
4. date-1-0217 "what financial freedom means to you" → backing each other's hopes
5. ice-2-0086 "ideal Sunday evening" → more hours together make closer friends
6. fri-2-0005 "bravest thing in the last few years" → deep talk is less awkward than predicted
7. date-1-0188 "who in your family you're most like" → 45 minutes of deeper questions
8. fri-2-0209 "most over-the-top way you've celebrated a tiny win" → people who share more are liked more
9. ice-2-0031 "advice that actually worked" → deep chats beat shallow ones
10. fri-2-0151 "a family talent you wish you shared" → people hold back compliments

**Re-match examples** (the only kind of "rewrite"): few, since the audit just did this pass.
1. date-2-0109 "which of my traits do you hope rubs off on you?": saying thanks out loud → backing each other's hopes for who they want to become
2. fri-3-0312 "what you'd tell your 16-year-old self": asking for help → remove instead, as nothing fits
3. date-3-0365 "if one of us wants more adventure": how couples talk about intimacy → remove, since the card isn't about intimacy

**How cards would be chosen.** A scripted batch per fact lists its candidate cards, and a reviewer ranks the best 5 by how directly the finding speaks to the question. Ties go to spreading facts across levels and sections. Everything else loses its `fact_id`. Every card keeps `source_id`.

## 3. How the nostalgic mix fits

- **It mirrors the 18+ rate.** Add a fourth pool kind, `nostalgic` (e.g. `friends-2-nostalgic`), and generalise the 18+ block plan into a "mixed-in pool" plan: block size from CONFIG (2 = one nostalgic card per block of 2, in a random spot). 18+ only exists in Dating and nostalgic only in Friends, so the two never mix. One shared mechanism serves both, with no duplicated code.
- **Party mode:** the non-nostalgic half comes from `dealFromMainPool`, which already picks party or general. No change is needed there.
- **18+ wording:** it changes only how a Party card's text is shown, after dealing. Nostalgic cards have no `text_classic`, so they always show their one wording.
- **Running out:** the nostalgic pool doesn't reshuffle. When it's used up, it falls back to normal cards, exactly as 18+ does. With ~60/50/40 per level, that's about 120/100/80 swipes per level before fallback.
- **No repeats and Back:** these already work by card id across pools, as the 18+ cards show. A card put back un-shown is uncounted, as in the 18+ plan.
- **Debug:** log `Way back mix` with nostalgic/normal running counts, like the existing 18+ count log.
- **Turning it off:** nostalgic cards are ordinary friendly cards, so `turnOffClearsVisit: false`. Already-dealt nostalgic cards stay; new swipes are normal.

## 4. Proposed order

1. **P6-0:** this report.
2. **P6-1 + P6-2 merged:** schema, validator and footnote cleanup in one pass. Both edit `questions.json`, `validate.py`, `cards.js` and `card-image.js`, and P6-1's "flag repeats" check is only meaningful once P6-2 fixes them. One test sweep instead of two. The report will still show the repeat list before and after.
3. **P6-3:** sources, then nostalgic cards in three rounds of 50, each born with the footnote rule (a fact only if one truly fits).
4. **P6-4:** the switch, mix and toolbar layout.
5. **P6-5:** final check and deploy.

Effort saved: one checkpoint sweep, and the bank is rewritten once. Nostalgic cards are written after the cap exists, so they never need a second pass.

## 5. Risks and questions

**Risks**
- **Toolbar width.** At 375 px the toolbar is 343 px wide: two switches take 151 px, the level controls 164 px, leaving about 24 px. A third switch needs about 70 px, so it won't fit on one row on phones. The plan is to let the switches drop to their own row above the level controls when they don't fit (only Friends, only on narrow screens). That costs about 44 px of card height. It's handled by the existing `fitCardToolbar()` measurement, so it never triggers when there's room.
- **Background colour.** Your Phase 5 rule says every toggle changes the background. With "the last switch that is on wins", the new switch's colour would hide Party or 18+ wording when both are on (question 2).
- **Pool size.** About 50 nostalgic cards per level runs out after about 100 swipes at that level, then the mix quietly becomes normal cards until Reset. That's fine for a night's play, but worth knowing.
- **New sources.** The two conversationcards.lol decks and benitaniapp.com will be checked (they load and match) before use. The nostalgia study will be checked against its abstract like the existing 63, and the step reports it if none passes.

**Questions for you**
1. **How lean?** The plan's cap means a finding on about 9% of cards (~300) and a source-only footnote on the rest. Is that right, or would you prefer a looser cap? For example, up to 15 cards per fact gives about 900 cards (27%).
2. **Colour for We go way back.** (a) Its own colour (e.g. a soft lilac "old photo" tint) shown only when it's the only switch on, so Party and 18+ wording keep their colours. (b) Its own colour that wins over Party when on. (c) A darker or sepia shade of each current Friends colour, so all combinations stay distinct (three new themes).
3. **Short label on phones.** The compact switch label would be "Way back". OK?
4. **Save image without a fact:** show a small "Card idea: The 36 Questions" credit in the narration box's place (recommended), or nothing?

## Decisions (owner, 2026-11-29)

1. **Loose cap:** a finding may appear on up to **15 cards** (not 5). About 900 cards (27%) keep a finding; the validator flags any finding on more than 15 cards. Keep only where it fits that card; the rest show only the source.
2. **Colour: option (c).** We go way back gets a darker or sepia shade of each Friends colour, so every combination stays distinct: three new themes (friends + way back, friends-party + way back, friends-party-adult + way back), all WCAG AA.
3. **Short label: "BFF"** on narrow toolbars (the full label stays "We go way back"). Being short, it may also let all three switches fit on one row at 375 px, which P6-4 will measure before adding a second row.
4. **Save image without a finding:** a small "Card idea: …" credit takes the narration box's place.

Order: P6-1 and P6-2 merged as proposed, pending the owner's "continue".

## Outcome (2026-11-29)

- P6-1 + P6-2 (merged): `nostalgic` on every card; `fact_id` optional, max 15 cards per finding. Reviewers kept 731 best fits; 2,609 cards show only their Card idea link. Save image shows "Card idea: …" when there's no finding.
- P6-3: 150 nostalgic cards (60 / 50 / 40; 128 questions, 22 dares). Sources added: two Conversation Cards decks and Beni Tanı (framework "Nostalgia"). Findings added: three from Wildschut et al. 2006 and 2010, checked against the PubMed abstracts. 28 nostalgic cards carry a finding.
- P6-4: `wayBack` switch ("BFF" on phones). The shuffler's 18+ plan became a shared mixed-in plan (`MIX_KINDS`): 1 nostalgic card in every 2. `themeModifier: 'wayback'` gives three sepia themes. The toolbar stacks (`.is-stacked`) when three switches don't fit.
- Totals now: 3,490 cards, 27 sources, 66 facts, 759 cards with a finding.
