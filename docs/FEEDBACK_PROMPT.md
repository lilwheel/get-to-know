# Feedback prompt: card changes

Paste everything below the line into a new Claude Code session opened in this repo, after putting the latest CSV export in `feedback/`.

To get the export: open the form's response Sheet, then File → Download → Comma-separated values (.csv), and save it in `feedback/`. The newest CSV there is the one used.

---

Act on the card feedback.

1. Run `python scripts/ingest_feedback.py`, then read `feedback/REPORT.md`. It groups the results by section.
2. For each section with ratings, propose a short table of changes, one row per card worth touching. Start with the flagged ones (under 3 stars, mostly "Drop it"), then any card whose comments point to a clear fix. For each: card id, current text, the decision (**keep**, **rewrite** with the new text written out, or **remove**) and a one-line reason. Leave cards with good scores alone.
3. When rewriting, keep the card's section, level or mode, type (question or dare) and flags, and follow that section's own rules:
   - **Every section:** questions are open-ended (never yes/no), short, and sound like something a person would say aloud. British spelling. The new text must not repeat a card already in the bank. If the card has a `fact_id`, check that the finding still fits the new wording, or remove it.
   - **Icebreaker:** for people who have just met, so even Level 3 stays comfortable between near-strangers. Never 18+.
   - **Dating:** for couples, warm and never graphic. Only cards marked 18+ (Levels 2 and 3) may be about sex, and those stay about desires, needs, boundaries and communication.
   - **Friends & Teammates:** must work for colleagues as well as friends. Party cards say "take a sip", never other drinking words, and need a matching `text_classic`. "We go way back" cards are about shared history and are never Party cards.
   - **Large Groups:** used in classrooms from age 12, so nothing about romance, bodies, alcohol, money worries, religion, politics or loss, and nothing that puts one person on the spot. The question must work in its mode (This or That offers a choice) and for every age band in its `ages`.
   - **Barkada Nights:** kanal, not cruel. Taglish as the barkada actually talks, the question plain and the answer as the joke. Punch up, never down: no jokes about bodies, being poor, skin colour, region, ethnicity, religion, disability, or gender and sexuality as the butt. No real names. Frank at Kanalest but never graphic. If the local `docs/VOICE_GUIDE.md` exists, follow it too.
4. **Stop and wait for my approval.** Change nothing until I say which rows to apply.
5. Apply only the approved rows to `data/questions.json`. A removed card is deleted; don't reuse its id. A rewritten card keeps its id.
6. Run `python scripts/validate.py` and fix anything it fails on.
7. Bump nothing else. Commit only the card file (never anything in `feedback/`: check `git status` first, it must show nothing from there), and push.

Privacy: the repo and site are public. Never commit `feedback/`, and never copy responders' comments into commit messages, code or any file outside `feedback/`.
