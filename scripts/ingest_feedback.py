"""Turn the Barkada Nights feedback export into a short report.

Reads the newest .csv in feedback/ (the Google Sheet behind the "Rate this"
form, downloaded with File > Download > Comma-separated values), joins each
response to its card in the question bank, and writes feedback/REPORT.md:

  - a summary: responses, cards rated, average stars per level
  - flags: cards averaging under 3 stars, cards mostly "Drop it" (both need
    at least 3 ratings), card ids that aren't in the bank, and cards with
    no ratings yet
  - one table row per rated card, worst first: id, text, ratings, average
    stars, keep / tweak / drop counts and the comments as written

feedback/ is git-ignored: the repo is public, so the export and the report
must never be committed. Comments stay in feedback/REPORT.md only.

Columns are matched by their question titles, loosely, so small wording
changes in the form don't break it:
  "Card ID", "How fun was this card?", "Should we keep it?",
  "Anything else? (optional)"

Run from anywhere:  python3 scripts/ingest_feedback.py
Use a particular file instead of the newest:  python3 scripts/ingest_feedback.py path/to/export.csv
"""

import csv
import json
import re
import sys
from collections import defaultdict
from pathlib import Path

PROJECT_ROOT = Path(__file__).resolve().parent.parent
FEEDBACK_DIR = PROJECT_ROOT / "feedback"
REPORT_PATH = FEEDBACK_DIR / "REPORT.md"
# Every card file the app loads (CONFIG.questionFileUrls); missing files are skipped.
BANK_PATHS = [PROJECT_ROOT / "data" / "questions.json"]
SECTION = "barkada"
LEVEL_NAMES = {1: "Kanal", 2: "Kanalers", 3: "Kanalest"}

LOW_STARS = 3          # flag cards averaging under this
MIN_RATINGS = 3        # ...but only once they have this many ratings
VERDICTS = ("Keep it", "Tweak it", "Drop it")

# Each column: words that identify its title (all must appear, any case).
COLUMN_KEYS = {
    "card_id": [("card", "id")],
    "stars": [("fun",), ("star",), ("rating",), ("rate",)],
    "verdict": [("keep",), ("verdict",)],
    "comment": [("anything",), ("comment",), ("else",)],
}


def find_columns(header):
    """Map each field to its column index, by loose title match."""
    found = {}
    lowered = [h.strip().lower() for h in header]
    for field, options in COLUMN_KEYS.items():
        for words in options:
            for index, title in enumerate(lowered):
                if index in found.values():
                    continue
                if all(word in title for word in words):
                    found[field] = index
                    break
            if field in found:
                break
    missing = [field for field in ("card_id", "stars", "verdict") if field not in found]
    if missing:
        sys.exit(f"Couldn't find the {', '.join(missing)} column(s) in: {header}")
    return found


def parse_stars(value):
    """'4', '4 stars' or '4/5' -> 4; anything else -> None."""
    match = re.match(r"\s*([1-5])(?!\d)", value or "")
    return int(match.group(1)) if match else None


def parse_verdict(value):
    """'Keep it', 'Tweak it' or 'Drop it' (matched by its first word, any case); else None."""
    text = (value or "").strip().lower()
    for verdict in VERDICTS:
        if verdict.split()[0].lower() in text:
            return verdict
    return None


def load_bank():
    """Every Barkada Nights card in the bank, by id."""
    cards = {}
    for path in BANK_PATHS:
        if path.exists():
            for card in json.loads(path.read_text(encoding="utf-8")):
                if card.get("section") == SECTION:
                    cards[card["id"]] = card
    return cards


def newest_csv():
    """The most recently changed .csv in feedback/; exit with a hint if there is none."""
    files = sorted(FEEDBACK_DIR.glob("*.csv"), key=lambda p: p.stat().st_mtime)
    if not files:
        sys.exit(f"No .csv found in {FEEDBACK_DIR}. Download the Sheet as CSV and put it there.")
    return files[-1]


def cell(text):
    """Make text safe inside a Markdown table cell."""
    return " ".join(str(text).split()).replace("|", "\\|")


def main():
    """Read the export, total the ratings per card and write feedback/REPORT.md."""
    csv_path = Path(sys.argv[1]) if len(sys.argv) > 1 else newest_csv()
    bank = load_bank()

    with csv_path.open(encoding="utf-8-sig", newline="") as handle:
        rows = list(csv.reader(handle))
    if not rows:
        sys.exit(f"{csv_path.name} is empty.")
    columns = find_columns(rows[0])

    ratings = defaultdict(lambda: {"stars": [], "verdicts": [], "comments": []})
    unknown = defaultdict(int)
    responses = 0
    for row in rows[1:]:
        if not any(field.strip() for field in row):
            continue
        get = lambda field: row[columns[field]].strip() if field in columns and columns[field] < len(row) else ""
        card_id = get("card_id")
        responses += 1
        if card_id not in bank:
            unknown[card_id or "(blank)"] += 1
            continue
        entry = ratings[card_id]
        stars = parse_stars(get("stars"))
        if stars is not None:
            entry["stars"].append(stars)
        verdict = parse_verdict(get("verdict"))
        if verdict:
            entry["verdicts"].append(verdict)
        if get("comment"):
            entry["comments"].append(get("comment"))

    # Per-card numbers
    table = []
    for card_id, entry in ratings.items():
        count = max(len(entry["stars"]), len(entry["verdicts"]))
        average = sum(entry["stars"]) / len(entry["stars"]) if entry["stars"] else None
        counts = {v: entry["verdicts"].count(v) for v in VERDICTS}
        table.append({"id": card_id, "card": bank[card_id], "count": count, "average": average,
                      "counts": counts, "comments": entry["comments"]})
    # Worst first: lowest average, then most drops
    table.sort(key=lambda r: (r["average"] if r["average"] is not None else 6,
                              -r["counts"]["Drop it"], r["id"]))

    # Each flag needs MIN_RATINGS of the answers it is based on: stars for the
    # low-stars flag, keep/tweak/drop verdicts for the mostly-dropped flag.
    low = [r for r in table if len(ratings[r["id"]]["stars"]) >= MIN_RATINGS and r["average"] < LOW_STARS]
    drops = [r for r in table if sum(r["counts"].values()) >= MIN_RATINGS
             and r["counts"]["Drop it"] * 2 > sum(r["counts"].values())]
    unrated = sorted(set(bank) - set(ratings))

    # Average stars per level
    by_level = defaultdict(list)
    for card_id, entry in ratings.items():
        by_level[bank[card_id].get("level")].extend(entry["stars"])

    lines = [
        "# Barkada Nights feedback report",
        "",
        f"From `{csv_path.name}`. Private: feedback/ is git-ignored, never commit it or copy comments elsewhere.",
        "",
        "## Summary",
        "",
        f"- Responses: {responses}",
        f"- Cards rated: {len(ratings)} of {len(bank)}",
    ]
    for level in sorted(LEVEL_NAMES):
        stars = by_level.get(level, [])
        avg = f"{sum(stars) / len(stars):.1f} stars from {len(stars)} ratings" if stars else "no ratings yet"
        lines.append(f"- Level {level} ({LEVEL_NAMES[level]}): {avg}")

    lines += ["", "## Flags", ""]
    lines.append(f"**Under {LOW_STARS} stars** (at least {MIN_RATINGS} ratings): "
                 + (", ".join(f"`{r['id']}` ({r['average']:.1f})" for r in low) or "none"))
    lines.append("")
    lines.append(f"**Mostly \"Drop it\"** (at least {MIN_RATINGS} ratings): "
                 + (", ".join(f"`{r['id']}` ({r['counts']['Drop it']} of {sum(r['counts'].values())})" for r in drops) or "none"))
    lines.append("")
    lines.append("**Card ids not in the bank:** "
                 + (", ".join(f"`{cell(i)}` ({n})" for i, n in sorted(unknown.items())) or "none"))
    lines.append("")
    lines.append(f"**No ratings yet ({len(unrated)}):** " + (", ".join(f"`{i}`" for i in unrated) or "none"))

    lines += ["", "## Cards, worst first", "",
              "| Card | Text | Ratings | Avg stars | Keep | Tweak | Drop | Comments |",
              "|---|---|---|---|---|---|---|---|"]
    for r in table:
        avg = f"{r['average']:.1f}" if r["average"] is not None else "–"
        comments = " / ".join(f"“{cell(c)}”" for c in r["comments"]) or ""
        lines.append(f"| `{r['id']}` | {cell(r['card']['text'])} | {r['count']} | {avg} | "
                     f"{r['counts']['Keep it']} | {r['counts']['Tweak it']} | {r['counts']['Drop it']} | {comments} |")

    REPORT_PATH.write_text("\n".join(lines) + "\n", encoding="utf-8")
    print(f"Wrote {REPORT_PATH.relative_to(PROJECT_ROOT)}: {responses} responses, {len(ratings)} cards rated, "
          f"{len(low)} under {LOW_STARS} stars, {len(drops)} mostly dropped, {len(unknown)} unknown ids, "
          f"{len(unrated)} unrated.")


if __name__ == "__main__":
    main()
