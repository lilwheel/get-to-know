# Phase 8 evaluation: Beta area, Barkada Nights and card feedback

Working summary for Phase 8. Later steps refer to this instead of re-reading whole files.

Plan names vs the app: "Share" is the **Save** button (top right of the header since Phase 5; the magnifier big view sits beside it). Phases 6 and 7 are finished (PROGRESS.md), so this phase builds on four sections, the big view and the Phase 7 code sweep.

## 1. How the homepage and sections work today, and where the Beta area fits

**Homepage.** `renderSectionButtons()` (js/app.js) builds rows from `CONFIG.startScreenRows`: Icebreaker | Large Groups as a split row, then Friends & Teammates, then Dating. Each button wears its section's theme. "Reset seen cards" is a text button under them. The start screen is a centred flex column; a short-screen rule (`max-height: 700px`) tightens the gaps.

**Room left on the closed homepage** (measured, content height vs screen):

| Size | Spare height |
| --- | --- |
| 375 × 812 | 103 px |
| 375 × 667 | 91 px |
| 360 × 740 | **0 px** (already exactly full) |
| 820 × 1180 | 459 px |
| 1280 × 720 | **0 px** (already exactly full) |
| 1024 × 600 | 20 px |

A Beta button on its own row (44 px tap height + gap) would make the closed homepage scroll at 1280 × 720, 1024 × 600 and 360 × 740. **Proposal: put "Beta" on the same row as "Reset seen cards"** (two quiet text-style buttons side by side, "Reset seen cards · Beta ▾"). The closed homepage then keeps exactly its current height. Its look is unchanged apart from the extra word on that row.

**The Beta area.** A `<div id="beta-area" hidden>` after that row, built from a new `CONFIG.betaSections` list (initially `['barkada']`). It holds the line "Try new sections before they're finished. Tell us what you think." and one smaller button per beta section with a "Beta" sticker. The Beta button is a real `<button aria-expanded aria-controls="beta-area">`. Opening it removes `hidden` and scrolls the area into view (`scrollIntoView`, smooth unless `prefers-reduced-motion`). Closing hides it again. It's closed on every visit: no storage.

- Section buttons reuse `createSectionButton()`. Only the size and the sticker are new, via a modifier class.
- Promoting a beta section later: move its id from `betaSections` into `startScreenRows`. No code changes.

**The section itself** reuses everything Friends & Teammates uses: questions and dares, three levels, Go Deeper/Shallower, Pass, Save, the big view, the shuffler (one new section id), the swipe stack and the theme system.

**New, small and generic (in CONFIG, not hard-coded):**
- **Section gate** (`sections.barkada.gate`: heading, message, storageKey). `chooseSection()` shows `askToConfirm()` the first time per session, as the Large Groups setup form does. Cancel stays on the homepage. `restorePlace()` won't reopen Barkada after a reload in a new tab until the gate is confirmed again.
- **Per-section level names** (`sections.barkada.levelNames`: Kulitan / Chismis / Kanal). These fall back to the global Light / Personal / Deep, and are used by the level indicator, its screen-reader label and the Save image. Since then: Kanal / Kanalers / Kanalest (decision 5 below).
- **Per-section Save credit** (`sections.barkada.imageCredit`: "Getting to Know — Barkada Nights (Beta)"). It falls back to `CONFIG.cardImage.credit`.
- **Rate this** (P8-4): `CONFIG.feedbackFormPrefillUrl` (the plan's FEEDBACK_FORM_PREFILL_URL), with CARD_ID_HERE replaced by the URL-encoded card id. When the setting is empty, the button is hidden. Shown only where `sections[id].feedback` is true. The "rated" ticks are stored in localStorage as a list of card ids. Since then: P8-4 built it as one `CONFIG.feedback` object instead: `formUrl`, `cardIdPlaceholder`, the `sections` list that shows it (`['barkada']`), the labels and the storage key (`getting-to-know.rated-ids`).

## 2. The scrolling Beta area at the test sizes

- **Closed:** the page is unchanged at every size (the Beta button shares the Reset row).
- **Open:**
  - **Phones (375 × 812, 375 × 667, 360 × 740):** the page grows by the intro line plus one button (about 150 px) and scrolls. The area scrolls into view below the main buttons.
  - **820 × 1180:** there's room for it without any scrolling.
  - **1280 × 720 and 1024 × 600 (projectors):** the page scrolls by about 150 px. On a projector the presenter sees the main sections scroll up and the Beta area come into view. That's fine for occasional use, and the area closes again with one click.
- The start screen is a centred flex column, so when content is taller than the screen it must start at the top rather than be clipped. P8-1 checks this. Today it never overflows.

## 3. Schema and layout changes

- **Section id `barkada`, ids `bkd-<level>-<4 digits>`.** These are added to `SECTION_ID_PREFIX` and the levelled-section list in validate.py.
- **Card fields:** the same as Friends (type question/dare, level 1–3), plus an optional `trend_year` (a number such as 2026) on cards that lean on a current trend.
  - `adult`, `party` and `nostalgic` stay false. The section's own gate covers 18+.
  - Every Barkada card uses `source_id: "original-barkada"`.
- **Source `original-barkada`:** "Original — Getting to Know Barkada Nights beta", with no URL. The validator currently requires a URL on every source, so it will allow an empty URL for sources marked `"original": true` only.
- **Footnote:** with no finding and no source link, the footnote would be an empty box. Proposal: show no footnote at all on such cards, on screen and in the Save image (question 4).
- **Review flags:** a short list of slurs and punch-down words, printed as **"Review"** warnings that don't fail the validator (the plan says flag, don't delete). The list covers slurs about gender and sexuality, body and weight, skin colour, region (e.g. Bisaya/Ilocano jokes), ethnicity, religion, disability and poverty, plus explicit sexual terms. Every hit needs a human look.
- **Rate this placement:** the plan says the bottom controls next to Share, but Save moved to the header in Phase 5 because the bottom felt crowded with three buttons. Barkada Nights has no switches, so **the toolbar's left side (where switches sit in Friends) is empty. I'd put "Rate this ☆" there**, with the level controls on the right. It turns into "Rated ✓" after the tap.

## 4. Two theme options for Barkada Nights

Both use the same flat, inked style, with `--ink` (#34402A) text. Neither page hue is used by any other section (existing: leaf green 78°, peach 14°, butter 45°, lavender 270°).

**Option A: "Sari-sari" (teal and hot pink)**: a bright neighbourhood-store feel.

| Token | Hex | Use | Ink contrast |
| --- | --- | --- | --- |
| `--teal-light` | `#BFE6DE` | Page | 8.15 : 1 |
| `--teal` | `#86CFC1` | Primary buttons | 6.12 : 1 |
| `--teal-shade` | `#76C6B6` | Pressed | 5.50 : 1 |
| `--hot-pink` | `#EE93C4` | Accent: DARE and Beta stickers, switch, Rated tick | 5.02 : 1 |

**Option B: "Jeepney" (sky blue and tomato)**: jeepney paint and sunny streets.

| Token | Hex | Use | Ink contrast |
| --- | --- | --- | --- |
| `--sky-light` | `#C6E0F5` | Page | 8.04 : 1 |
| `--sky` | `#8FC3EA` | Primary buttons | 5.84 : 1 |
| `--sky-shade` | `#7FB8E5` | Pressed | 5.17 : 1 |
| `--tomato` | `#F48C73` | Accent | 4.62 : 1 |

- **Recommendation: A.** Teal is a hue the app doesn't use anywhere (168°), so Barkada Nights reads as clearly new. B's sky blue sits nearer Icebreaker's periwinkle accent (206° vs 224°), and its tomato is close to Dating's coral.
- **A's hot pink:** it's a pink, but on a teal page it reads differently from Dating's peach-and-rose.

## 5. Proposed order

1. **P8-0:** this report.
2. **P8-1:** the Beta area.
3. **P8-2:** the section, gate, schema, validator and 10 sample cards.
4. **P8-3a/b/c:** cards, one level per checkpoint.
5. **P8-4:** Rate this (needs your prefill link).
6. **P8-5:** feedback script and prompt.
7. **P8-6:** accessibility and layout.
8. **P8-7:** final check and deploy.

That's the plan's order. Two small suggestions:
- **Send the prefill link any time before P8-4.** I'll only store it then; it changes nothing earlier.
- **P8-5 doesn't depend on the cards,** so it could come straight after P8-2 if you'd rather review the card levels later. I'd still keep the plan's order unless you say so.

**Effort saved:**
- The gate, level names and credit are three small CONFIG-driven hooks rather than Barkada-specific code.
- The Beta list reuses the section-button builder.
- The validator rules extend the Friends rules.
- Cards are written by level, so each checkpoint reviews one level only.

## 6. Risks and questions

**Risks**
- **Homepage height:** handled by sharing the Reset row (section 1). A Beta button on its own row would break "fits without scrolling" at three of the test sizes.
- **Tone:** kanal humour that stays "not cruel" is a judgement call. Each level gets 15 samples for your review, the validator flags risky words, and an independent reviewer pass checks punch-down and explicitness before each checkpoint (as in Phase 7).
- **Taglish voice:** I write natural Taglish, but you're the judge of what sounds like a real barkada. Expect rewrites at 3a–3c, as the plan says.
- **Google Form:** it opens in a new tab (on phones, a new browser tab or the Forms app). The app sends nothing itself. If a phone blocks pop-ups, the link still opens because it's a direct tap on a real link (`<a target="_blank">`), not a script-opened window.
- **Public repo:** `feedback/` goes in `.gitignore` in P8-5, before any CSV exists, and `git check-ignore` is run before every commit from then on.

**Questions**
1. **Theme:** A (teal and hot pink) or B (sky and tomato)?
2. **Beta button on the Reset row** ("Reset seen cards · Beta ▾"), so the closed homepage keeps its height. OK?
3. **Rate this in the toolbar's empty left side** ("Rate this ☆", then "Rated ✓"), rather than the bottom row. OK?
4. **Original cards:** no footnote box at all, since there's no finding and no link? Or a small plain line, "Original card · Barkada Nights beta"?
5. **Level names on screen:** Kulitan / Chismis / Kanal in the level indicator (instead of Light / Personal / Deep)?
6. **Kanal boundaries:** are classic Pinoy double meanings fine at Level 3? For example talong / hotdog / "pang-matagalan" style innuendo, "ano'ng type mo" and "body count?"-adjacent jokes that never ask for real numbers. And should Level 3 dares stay to performances such as a seductive voice-over of a grocery list, or a dramatic telenovela confession?
7. **Validator review flags:** should they show as warnings (validation still passes), or should they fail until each is checked and allow-listed?

## Decisions (owner, 2026-12-15)

1. **Theme A, "Sari-sari",** in the spirit of sari-sari store sachets, chip bags and cola. The teal page and buttons echo sachet strips, and the hot pink accent echoes candy and chip packs. Tokens as in section 4: `#BFE6DE` / `#86CFC1` / `#76C6B6` / `#EE93C4`. Cola red is too dark to carry ink text at AA (about 3 : 1), so it isn't a text colour. If it's wanted at all, it can only be a small detail with no text on it, and P8-2 shows the theme for review first.
2. **Beta button on the "Reset seen cards" row.** The closed homepage keeps its current height.
3. **Rate this in the toolbar's left side** ("Rate this ☆", then "Rated ✓").
4. **Original cards have no footnote** at all, on screen or in the Save image.
5. **Level names: Kanal / Kanalers / Kanalest** for Levels 1, 2 and 3. They're shown in the level indicator, its screen-reader label and the Save image. The level content stays as planned: L1 light teasing and Pinoy life (kulitan), L2 podcast-style chismis and "spill the tea", L3 cheeky and green.
6. **Kanal boundaries OK:** classic double meanings (talong, hotdog, "pang-matagalan") and "body count"-style teasing that never asks for real numbers. Level 3 dares stay as performances the person controls (a seductive grocery-list voice-over, a telenovela confession).
7. **Validator review flags are warnings:** printed under "Review", and validation still passes.

Order: as proposed (the plan's order), pending the owner's "continue".

## Tone decision (owner, 2026-12-15, after P8-3a)

"More spicy, offensive, but punching up. This is the point." Barkada Nights is spicier: mura is fine, and so are roasts of politicians (unnamed), traffic and the MRT, bosses, landlords, flexing or guilt-tripping relatives, fake news, and friends' habits (late, kuripot, "Libre ko!" then gone). Still never: gender, sexuality, bodies, skin, region, ethnicity, religion, disability, being poor, real names, or explicit content. Each level gets an independent review for punching down before its checkpoint. Level 1 was rewritten this way. The review caught 4 borderline cards (MRT riders as the joke, an airhead beauty-queen stereotype, a loan card that could mock needing money, a swardspeak impression risk), and all four were fixed.
