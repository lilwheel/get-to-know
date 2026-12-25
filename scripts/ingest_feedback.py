"""Turn the card feedback export into a short report, grouped by section.

Reads the newest .csv in feedback/ (the Google Sheet behind the Rate link's
form, downloaded with File > Download > Comma-separated values), joins each
response to its card in the question bank, and writes feedback/REPORT.md:

  - an overview: responses, cards rated and average stars per section
  - card ids that aren't in the bank
  - then for each section with ratings: average stars per level (or Large
    Groups mode), its flagged cards (averaging under 3 stars, or mostly
    "Drop it"; both need at least 3 ratings) and one table row per rated
    card, worst first: id, text, ratings, average stars, keep / tweak / drop
    counts and the comments as written

feedback/ is git-ignored: the repo is public, so the export and the report
must never be committed. Comments stay in feedback/REPORT.md only.

Columns are matched by keywords in their titles, so rewording a question
doesn't break it. A column no keyword matches is found by its place in the
form instead: Timestamp, Card ID, rating, keep / tweak / drop, comment.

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

# Each section by its card id prefix ("ice-1-0001"), in report order: its name
# and the names of its levels, or of its modes in Large Groups. The words are
# the app's own (js/config.js).
LEVELS = {1: "Level 1 (Light)", 2: "Level 2 (Personal)", 3: "Level 3 (Deep)"}
SECTIONS = {
    "ice": ("Icebreaker", LEVELS),
    "date": ("Dating", LEVELS),
    "fri": ("Friends & Teammates", LEVELS),
    "grp": ("Large Groups", {"think_pop": "Think & Pop", "pair_share": "Pair Share",
                             "speed_sharing": "Speed Sharing", "this_or_that": "This or That"}),
    "bkd": ("Barkada Nights", {1: "Level 1 (Kanal)", 2: "Level 2 (Kanalers)", 3: "Level 3 (Kanalest)"}),
}

LOW_STARS = 3          # flag cards averaging under this
MIN_RATINGS = 3        # ...but only once they have this many ratings
VERDICTS = ("Keep it", "Tweak it", "Drop it")

# Each column: the word combinations that identify its title (every word in a
# combination must start a word of the title, any case), then its place in the
# form's export, used when no title matches.
COLUMNS = {
    "card_id": ([("card", "id")], 1),
    "stars": ([("good",), ("fun",), ("rat",), ("star",)], 2),
    "verdict": ([("keep",), ("verdict",), ("tweak",), ("drop",)], 3),
    "comment": ([("anything",), ("comment",), ("else",)], 4),
}


def title_matches(title, words):
    """True if every word starts some word of the title ("rat" fits "Rating", not "separate")."""
    title_words = re.findall(r"[a-z]+", title.lower())
    return all(any(t.startswith(word) for t in title_words) for word in words)


def find_columns(header):
    """Map each field to its column index: by its title, or else by its place."""
    found = {}
    for field, (options, _) in COLUMNS.items():
        for words in options:
            index = next((i for i, title in enumerate(header)
                          if i not in found.values() and title_matches(title, words)), None)
            if index is not None:
                found[field] = index
                break
    for field, (_, place) in COLUMNS.items():
        if field not in found and place < len(header) and place not in found.values():
            print(f"No title matched the {field} column; using column {place + 1}, \"{header[place]}\".")
            found[field] = place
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
    """Every card in the bank, by id."""
    cards = {}
    for path in BANK_PATHS:
        if path.exists():
            cards.update((card["id"], card) for card in json.loads(path.read_text(encoding="utf-8")))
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


def read_responses(csv_path, bank):
    """Read the export: (number of responses, ratings per card id, unknown ids with counts)."""
    with csv_path.open(encoding="utf-8-sig", newline="") as handle:
        rows = [row for row in csv.reader(handle) if any(field.strip() for field in row)]
    if not rows:
        sys.exit(f"{csv_path.name} is empty.")
    columns = find_columns(rows[0])

    ratings = defaultdict(lambda: {"stars": [], "verdicts": [], "comments": []})
    unknown = defaultdict(int)
    for row in rows[1:]:
        answers = {field: row[index].strip() if index < len(row) else "" for field, index in columns.items()}
        card_id = answers["card_id"]
        if card_id not in bank:
            unknown[card_id or "(blank)"] += 1
            continue
        entry = ratings[card_id]
        stars = parse_stars(answers["stars"])
        if stars is not None:
            entry["stars"].append(stars)
        verdict = parse_verdict(answers["verdict"])
        if verdict:
            entry["verdicts"].append(verdict)
        if answers.get("comment"):
            entry["comments"].append(answers["comment"])
    return len(rows) - 1, ratings, unknown


def average(stars):
    """The mean of a list of stars, or None if it's empty."""
    return sum(stars) / len(stars) if stars else None


def count_of(number, noun):
    """'1 rating', '2 ratings'."""
    return f"{number} {noun}" if number == 1 else f"{number} {noun}s"


def describe_average(stars):
    """'3.4 stars from 5 ratings', or 'no ratings yet'."""
    return f"{average(stars):.1f} stars from {count_of(len(stars), 'rating')}" if stars else "no ratings yet"


def score_card(card, entry):
    """One card's numbers: ratings, average stars, verdict counts, comments and its flags."""
    counts = {verdict: entry["verdicts"].count(verdict) for verdict in VERDICTS}
    verdict_total = len(entry["verdicts"])
    mean = average(entry["stars"])
    return {
        "card": card,
        "count": max(len(entry["stars"]), verdict_total),
        "average": mean,
        "counts": counts,
        "comments": entry["comments"],
        # Each flag needs MIN_RATINGS of the answers it is based on: stars for
        # low stars, keep/tweak/drop verdicts for mostly dropped.
        "is_low": len(entry["stars"]) >= MIN_RATINGS and mean < LOW_STARS,
        "is_dropped": verdict_total >= MIN_RATINGS and counts["Drop it"] * 2 > verdict_total,
    }


def section_report(name, groups, cards, ratings):
    """One section's part of the report, as lines: averages, flags and its cards, worst first."""
    scores = [score_card(card, ratings[card["id"]]) for card in cards if card["id"] in ratings]
    # Worst first: lowest average, then most drops. No stars at all goes last.
    scores.sort(key=lambda s: (s["average"] if s["average"] is not None else 6,
                               -s["counts"]["Drop it"], s["card"]["id"]))
    lines = [f"## {name}", ""]
    for group, group_name in groups.items():
        in_group = [card["id"] for card in cards if group in (card.get("level"), card.get("mode"))]
        rated = [card_id for card_id in in_group if card_id in ratings]
        stars = [star for card_id in rated for star in ratings[card_id]["stars"]]
        lines.append(f"- {group_name}: {describe_average(stars)}; {len(rated)} of {len(in_group)} cards rated")

    low = ", ".join(f"`{s['card']['id']}` ({s['average']:.1f})" for s in scores if s["is_low"])
    dropped = ", ".join(f"`{s['card']['id']}` ({s['counts']['Drop it']} of {sum(s['counts'].values())})"
                        for s in scores if s["is_dropped"])
    lines += ["",
              f"**Under {LOW_STARS} stars** (at least {MIN_RATINGS} ratings): {low or 'none'}", "",
              f"**Mostly \"Drop it\"** (at least {MIN_RATINGS} ratings): {dropped or 'none'}", "",
              "| Card | Text | Ratings | Avg stars | Keep | Tweak | Drop | Comments |",
              "|---|---|---|---|---|---|---|---|"]
    for s in scores:
        mean = f"{s['average']:.1f}" if s["average"] is not None else "–"
        comments = " / ".join(f"“{cell(comment)}”" for comment in s["comments"])
        verdicts = " | ".join(str(s["counts"][verdict]) for verdict in VERDICTS)
        lines.append(f"| `{s['card']['id']}` | {cell(s['card']['text'])} | {s['count']} | {mean} | {verdicts} | {comments} |")
    return lines + [""]


def main():
    """Read the export and write feedback/REPORT.md, one part per section."""
    csv_path = Path(sys.argv[1]) if len(sys.argv) > 1 else newest_csv()
    bank = load_bank()
    responses, ratings, unknown = read_responses(csv_path, bank)
    cards_by_section = {prefix: [card for card_id, card in bank.items() if card_id.split("-")[0] == prefix]
                        for prefix in SECTIONS}

    lines = [
        "# Card feedback report",
        "",
        f"From `{csv_path.name}`. Private: feedback/ is git-ignored, never commit it or copy comments elsewhere.",
        "",
        f"{count_of(responses, 'response')}, {len(ratings)} of {len(bank)} cards rated.",
        "",
    ]
    for prefix, (name, _) in SECTIONS.items():
        stars = [star for card in cards_by_section[prefix] if card["id"] in ratings
                 for star in ratings[card["id"]]["stars"]]
        lines.append(f"- {name}: {describe_average(stars)}")
    unknown_list = ", ".join(f"`{cell(card_id)}` ({count})" for card_id, count in sorted(unknown.items()))
    lines += ["", f"**Card ids not in the bank:** {unknown_list or 'none'}", ""]

    for prefix, (name, groups) in SECTIONS.items():
        if any(card["id"] in ratings for card in cards_by_section[prefix]):
            lines += section_report(name, groups, cards_by_section[prefix], ratings)

    REPORT_PATH.write_text("\n".join(lines).rstrip() + "\n", encoding="utf-8")
    print(f"Wrote {REPORT_PATH.relative_to(PROJECT_ROOT)}: {count_of(responses, 'response')}, "
          f"{len(ratings)} cards rated, {len(unknown)} unknown ids.")


if __name__ == "__main__":
    main()
