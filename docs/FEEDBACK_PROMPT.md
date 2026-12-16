# Feedback prompt: Barkada Nights card changes

Paste everything below the line into a new Claude Code session opened in this repo, after putting the latest CSV export in `feedback/`.

To get the export: open the form's response Sheet, then File → Download → Comma-separated values (.csv), and save it in `feedback/`. The newest CSV there is the one used.

---

Act on the Barkada Nights card feedback.

1. Run `python scripts/ingest_feedback.py`, then read `feedback/REPORT.md`.
2. Propose a short table of changes, one row per card worth touching. Start with the flagged ones (under 3 stars, mostly "Drop it"), then any card whose comments point to a clear fix. For each: card id, current text, the decision (**keep**, **rewrite** with the new text written out, or **remove**) and a one-line reason. Leave cards with good scores alone.
3. Follow the Barkada Nights rules when rewriting: Taglish as the barkada actually talks, the question plain and the answer as the joke, punch up never down (no jokes about bodies, being poor, skin colour, region, ethnicity, religion, disability, or gender and sexuality as the butt; no real names; frank at Kanalest but never graphic), and keep the card's level and its type (question or dare). If the local `docs/VOICE_GUIDE.md` exists, follow it too.
4. **Stop and wait for my approval.** Change nothing until I say which rows to apply.
5. Apply only the approved rows to `data/questions.json`. A removed card is deleted; don't reuse its id. A rewritten card keeps its id.
6. Run `python scripts/validate.py` and fix anything it fails on.
7. Bump nothing else. Commit only the card file (never anything in `feedback/`: check `git status` first, it must show nothing from there), and push.

Privacy: the repo and site are public. Never commit `feedback/`, and never copy responders' comments into commit messages, code or any file outside `feedback/`.
