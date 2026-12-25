"""Validate the question bank, its sources and its facts.

Checks data/sources.json, data/facts.json, data/frameworks.json,
data/movements.json and data/questions.json and prints:
  - card counts per section and level (total, 18+, party, nostalgic and
    dares), Large Groups cards per mode and age band, how many party cards
    have Classic wording, and how many cards have a research fact
  - missing or invalid fields, and ids that are badly formed, don't match
    their section and level (or mode), or are used twice
  - sources with missing fields or a non-https url (an "original" source
    needs no url), and duplicate source ids or urls
  - source_ids that are not in sources.json, and a framework that doesn't
    match its source
  - facts with missing fields, a text over MAX_FACT_CHARACTERS, a non-https
    url, bad sections or adult_only, or a duplicate id
  - fact_ids that are not in facts.json, facts used outside their sections,
    18+ facts on cards that aren't 18+, party cards whose fact mentions
    drinking, and facts no card uses. A fact is optional: a card shows one
    only where it says something about that card
  - frameworks without an explanation (or with a very long one), and sources
    cards use that would be missing from the About the cards page
  - Meaningful Movements with a missing field, a long description, a link that
    isn't plain https (or has a tracking code), or an unknown category
  - facts repeated on more than MAX_CARDS_PER_FACT cards (listed by count)
  - nostalgic cards ("We go way back") outside Friends, or marked party or 18+
  - Barkada Nights cards ("barkada"): source "original-barkada", never 18+,
    party or nostalgic, trend_year a year when present; plus "Review"
    warnings (not failures) for slurs, punch-down and explicit words
  - Large Groups cards ("groups"): no level, a valid mode and ages, always a
    question, never 18+, party or nostalgic, This or That cards offering two or more
    options, and the child-safety word list (ages 12 and up)
  - exact duplicates (after lowercasing and removing punctuation)
  - near-duplicates (word-overlap similarity above 0.8); Large Groups cards
    are only compared with each other
  - questions that open like a yes/no question ("Do you...", "Have you...")
  - dares that end with a question mark (probably a question filed as a dare)
  - party cards outside Friends, and 18+ cards outside Dating levels 2 and 3
  - party cards that mention drinking other than "take a sip" (Party mode safety)
  - Classic wording ("text_classic", shown with 18+ wording on in Party mode):
    only on party cards, present on every card that needs it, different from
    the Gentle text, and within the Classic safety floor

Exits with status 1 if any problem is found, 0 otherwise.

Run from anywhere:  python3 scripts/validate.py
By default it checks data/questions.json, the card file the app loads.
Check other card files instead (checked together as one bank):
  python3 scripts/validate.py data/a.json data/b.json
"""

import json
import re
import string
import sys
from collections import Counter, defaultdict
from itertools import combinations
from pathlib import Path

# ----------------------------------------------------------
# Setup: file paths and rules
# ----------------------------------------------------------
PROJECT_ROOT = Path(__file__).resolve().parent.parent
QUESTIONS_PATH = PROJECT_ROOT / "data" / "questions.json"
SOURCES_PATH = PROJECT_ROOT / "data" / "sources.json"
FACTS_PATH = PROJECT_ROOT / "data" / "facts.json"
FRAMEWORKS_PATH = PROJECT_ROOT / "data" / "frameworks.json"
MOVEMENTS_PATH = PROJECT_ROOT / "data" / "movements.json"

# Sections and the id prefix each one uses ("ice-1-0001", "fri-2-0042",
# "grp-pair-0001").
SECTION_ID_PREFIX = {"icebreaker": "ice", "dating": "date", "friends": "fri", "groups": "grp",
                     "barkada": "bkd"}
SECTIONS = tuple(SECTION_ID_PREFIX)
LEVELLED_SECTIONS = ("icebreaker", "dating", "friends", "barkada")

# Barkada Nights (Beta): original cards, behind the section's own 18+ gate.
BARKADA_SECTION = "barkada"
BARKADA_SOURCE = "original-barkada"
# Words to look at again before a Barkada card ships: slurs and punch-down
# words (gender and sexuality, bodies, skin colour, regions and ethnic
# groups, religion, disability, being poor) and explicit terms. Kanal is
# fine; cruel or explicit isn't. A hit is a "Review" warning, not a failure:
# some uses are fine (e.g. swardspeak used to celebrate).
BARKADA_REVIEW_WORDS = ("bakla", "bading", "baklita", "tomboy", "tibo", "salot", "fag", "faggot", "tranny",
                        "mataba", "taba", "baboy", "chubby", "payat", "pangit", "negra", "negro", "nognog",
                        "maitim", "bisaya", "bisdak", "ilocano", "ilokano", "probinsyano", "intsik", "tsekwa",
                        "bumbay", "muslim", "kristiyano", "abnoy", "abnormal", "retard", "mongoloid", "bulag",
                        "pilay", "bingi", "pipi", "squatter", "mahirap", "dukha", "jologs", "titi", "puke",
                        "kantot", "jakol", "chupa", "suso", "hubad", "nude", "porn")

# Large Groups: cards have a mode (and the id says which) and the age bands
# they suit, instead of a level. Ages 12 and up, always clean.
GROUPS_SECTION = "groups"
GROUPS_MODE_ID_PART = {"think_pop": "pop", "pair_share": "pair", "speed_sharing": "speed",
                       "this_or_that": "this"}
GROUPS_MODES = tuple(GROUPS_MODE_ID_PART)
GROUPS_AGES = ("12-15", "16-18", "adults")
GROUPS_ID_PATTERN = re.compile(r"^grp-(" + "|".join(GROUPS_MODE_ID_PART.values()) + r")-(\d{4})$")
# Child safety: words a classroom card for 12-year-olds should never contain
# (romance, alcohol, private details, bodies, money, beliefs and loss). Whole words.
GROUPS_BANNED_WORDS = ("date", "dating", "crush", "kiss", "kissing", "boyfriend", "girlfriend",
                       "romantic", "romance", "sexy", "drink", "drinks", "drunk", "alcohol", "beer",
                       "wine", "party", "sip", "address", "phone number", "instagram", "snapchat",
                       "tiktok", "social media", "weight", "diet", "body", "religion", "religious",
                       "church", "god", "politics", "salary", "money", "rich", "poor", "divorce",
                       "died", "death", "funeral", "ex")
LEVELS = (1, 2, 3)
CARD_TYPES = ("question", "dare")
# Which sections may hold 18+ cards (and at which levels), and party cards.
ADULT_SECTIONS = ("dating",)
ADULT_ALLOWED_LEVELS = (2, 3)
PARTY_SECTIONS = ("friends",)
NOSTALGIC_SECTIONS = ("friends",)

# Every card has these. "fact_id" is optional (only where the finding says
# something about that card), "text_classic" only on some party cards and
# "trend_year" only on some Barkada Nights cards. Large Groups cards have
# "mode" and "ages" instead of "level".
QUESTION_FIELDS = ("id", "section", "level", "category", "adult", "type", "party",
                   "nostalgic", "text", "framework", "source_id")
GROUPS_QUESTION_FIELDS = tuple(f for f in QUESTION_FIELDS if f != "level") + ("mode", "ages")
# The About the cards page: "id" is the framework text sources and cards use,
# "name" is what the page calls it.
FRAMEWORK_FIELDS = ("id", "name", "explanation")
# The Meaningful Movements page. Add a category here before using it.
MOVEMENT_FIELDS = ("name", "description", "url", "category")
MOVEMENT_CATEGORIES = ("Environment", "Community", "Mental health", "Education", "LGBTQ+", "Animals")
MAX_MOVEMENT_WORDS = 24                # descriptions stay under 25 words
# Tracking or referral codes in a link: nothing may be added to these links.
TRACKING_PARAMETER = re.compile(r"[?&](utm_\w+|ref|referrer|affiliate|aff|fbclid|gclid)=", re.IGNORECASE)
SOURCE_FIELDS = ("id", "name", "title", "url", "framework")
# Every fact names its study (citation, title, url) and keeps the exact words
# it was checked against (evidence), so anyone can re-check it.
FACT_TEXT_FIELDS = ("id", "text", "citation", "title", "url", "evidence")

MAX_FACT_CHARACTERS = 160              # keeps the footnote short on a phone card
MAX_EXPLANATION_CHARACTERS = 300       # one or two sentences on the About page
MAX_CARDS_PER_FACT = 15                # a finding repeated more often stops being read
NEAR_DUPLICATE_THRESHOLD = 0.8         # word-overlap (Jaccard) similarity
QUESTION_ID_PATTERN = re.compile(r"^(" + "|".join(SECTION_ID_PREFIX.values()) + r")-([123])-(\d{4})$")
# Questions must be open-ended, so these opening words are flagged.
# "Would you rather" is allowed because it asks for a choice and a reason.
YES_NO_OPENERS = {"am", "are", "is", "was", "were", "do", "does", "did", "have", "has",
                  "had", "can", "could", "will", "would", "should", "shall", "may", "might"}
ALLOWED_OPENER_PHRASES = ("would you rather",)
# Party mode safety: cards say "take a sip", never these. Matched as whole words
# in party cards only (the Party rules screen, which mentions drinking, is in
# js/config.js and isn't checked here).
PARTY_BANNED_WORDS = ("drink", "drinks", "drinking", "drunk", "chug", "chugging", "shot", "shots",
                      "down it", "finish your", "bottoms up", "alcohol", "beer", "wine",
                      "booze", "pint", "pints")
# Classic wording (text_classic) may say "drink"/"drinks" instead of "take a sip",
# but the rules don't change: these stay banned (the safety floor).
CLASSIC_ALLOWED_WORDS = ("drink", "drinks")
CLASSIC_BANNED_PHRASES = ("finish your drink", "shot after shot", "count your drinks",
                          "drinks in a row", "every drink", "drive", "drives", "driving", "drove",
                          "drunk", "chugs", "downs")
# Classic drops the Gentle softeners; a Gentle card that has any of these needs
# a text_classic, and a text_classic must not contain them.
GENTLE_ONLY_PATTERN = re.compile(r"\bsips?\b|\bharmless(ly)?\b|\bor passes\b", re.IGNORECASE)


# ----------------------------------------------------------
# Data loading
# ----------------------------------------------------------

def load_json_list(path):
    """Load a JSON file that must contain a list; exit with a clear message if not."""
    relative_name = path.name
    try:
        data = json.loads(path.read_text(encoding="utf-8"))
    except FileNotFoundError:
        sys.exit(f"Couldn't find {relative_name}.")
    except json.JSONDecodeError as error:
        sys.exit(f"{relative_name} is not valid JSON: {error}")
    if not isinstance(data, list):
        sys.exit(f"{relative_name} must contain a JSON array.")
    return data


# ----------------------------------------------------------
# Shared helpers
# ----------------------------------------------------------

def is_filled_string(value):
    """True if the value is a string with visible text in it."""
    return isinstance(value, str) and value.strip() != ""


def normalise_text(text):
    """Lowercase and strip punctuation so trivial differences don't hide duplicates."""
    without_punctuation = text.lower().translate(str.maketrans("", "", string.punctuation + "’‘“”"))
    return " ".join(without_punctuation.split())


def word_overlap(words_a, words_b):
    """Jaccard similarity: shared words divided by all distinct words."""
    if not words_a or not words_b:
        return 0.0
    return len(words_a & words_b) / len(words_a | words_b)


def opens_like_yes_no(text):
    """True if the question starts like 'Do you...' rather than 'What...' or 'How...'."""
    lowered = text.strip().lower()
    if lowered.startswith(ALLOWED_OPENER_PHRASES):
        return False
    first_word = lowered.split()[0].strip(string.punctuation)
    return first_word in YES_NO_OPENERS


def question_label(question, index):
    """How a question is named in problem messages: its id, or its place in the file."""
    question_id = question.get("id")
    return question_id if is_filled_string(question_id) else f"question #{index + 1}"


def find_duplicate_values(values):
    """Return the text values that appear more than once (non-text values are skipped,
    because a malformed id such as a list can't be counted and is reported elsewhere)."""
    text_values = [value for value in values if isinstance(value, str)]
    return [value for value, count in Counter(text_values).items() if count > 1]


# ----------------------------------------------------------
# Source checks
# ----------------------------------------------------------

def check_sources(sources):
    """Check every source has all fields and that ids and URLs are unique."""
    problems = []
    for index, source in enumerate(sources):
        label = f"source #{index + 1}"
        if isinstance(source, dict) and is_filled_string(source.get("id")):
            label = source["id"]
        if not isinstance(source, dict):
            problems.append(f"{label}: must be an object")
            continue
        # An original source (cards written for this app) has no page to link
        required = [f for f in SOURCE_FIELDS if not (f == "url" and source.get("original") is True)]
        for field in required:
            if not is_filled_string(source.get(field)):
                problems.append(f"{label}: missing or empty '{field}'")
        if is_filled_string(source.get("url")) and not source["url"].startswith("https://"):
            problems.append(f"{label}: url should start with https://")
    for duplicate_id in find_duplicate_values(s.get("id") for s in sources if isinstance(s, dict)):
        problems.append(f"Duplicate source id: {duplicate_id}")
    for duplicate_url in find_duplicate_values(s.get("url") for s in sources if isinstance(s, dict) and s.get("url")):
        problems.append(f"Duplicate source url: {duplicate_url}")
    return problems


# ----------------------------------------------------------
# Framework checks (the About the cards page)
# ----------------------------------------------------------

def check_frameworks(frameworks, sources, questions):
    """The About page lists a source under its framework if a card cites it, so every
    framework needs an explanation, and every source a card uses must land on the page."""
    problems = []
    for index, framework in enumerate(frameworks):
        if not isinstance(framework, dict):
            problems.append(f"framework #{index + 1}: must be an object")
            continue
        label = framework["id"] if is_filled_string(framework.get("id")) else f"framework #{index + 1}"
        for field in FRAMEWORK_FIELDS:
            if not is_filled_string(framework.get(field)):
                problems.append(f"{label}: missing or empty '{field}' (frameworks.json)")
        length = len(framework.get("explanation") or "")
        if length > MAX_EXPLANATION_CHARACTERS:
            problems.append(f"{label}: explanation has {length} characters (max {MAX_EXPLANATION_CHARACTERS})")
    explained = [f.get("id") for f in frameworks if isinstance(f, dict)]
    for duplicate_id in find_duplicate_values(explained):
        problems.append(f"Duplicate framework id: {duplicate_id}")

    framework_by_source = {s["id"]: s.get("framework") for s in sources if isinstance(s, dict) and s.get("id")}
    for framework in sorted(set(filter(is_filled_string, framework_by_source.values())) - set(explained)):
        problems.append(f"{framework}: in sources.json but has no explanation in frameworks.json")
    used_sources = {q.get("source_id") for q in questions if isinstance(q, dict)} & set(framework_by_source)
    for source_id in sorted(used_sources):
        if framework_by_source[source_id] not in explained:
            problems.append(f"{source_id}: used by cards but missing from the About the cards page")
    used_frameworks = {framework_by_source[source_id] for source_id in used_sources}
    for framework in explained:
        if is_filled_string(framework) and framework not in used_frameworks:
            problems.append(f"{framework}: in frameworks.json but no card uses it")
    return problems


# ----------------------------------------------------------
# Movement checks (the Support these Meaningful Movements page)
# ----------------------------------------------------------

def check_movements(movements):
    """Check every organisation has all fields, a short description, a plain https link
    and a known category. An empty list is fine: the page says to check back soon."""
    problems = []
    for index, movement in enumerate(movements):
        label = f"movement #{index + 1}"
        if not isinstance(movement, dict):
            problems.append(f"{label}: must be an object")
            continue
        if is_filled_string(movement.get("name")):
            label = movement["name"]
        for field in MOVEMENT_FIELDS:
            if not is_filled_string(movement.get(field)):
                problems.append(f"{label}: missing or empty '{field}' (movements.json)")
        words = len(str(movement.get("description") or "").split())
        if words > MAX_MOVEMENT_WORDS:
            problems.append(f"{label}: description has {words} words (max {MAX_MOVEMENT_WORDS})")
        url = movement.get("url")
        if is_filled_string(url) and not re.fullmatch(r"https://[^\s/.]+(\.[^\s/.]+)+(/\S*)?", url):
            problems.append(f"{label}: '{url}' isn't a valid https link")
        if is_filled_string(url) and TRACKING_PARAMETER.search(url):
            problems.append(f"{label}: remove the tracking or referral code from the link")
        category = movement.get("category")
        if is_filled_string(category) and category not in MOVEMENT_CATEGORIES:
            problems.append(f"{label}: unknown category '{category}' (known: {', '.join(MOVEMENT_CATEGORIES)})")
    for field in ("name", "url"):
        for duplicate in find_duplicate_values(m.get(field) for m in movements if isinstance(m, dict) and m.get(field)):
            problems.append(f"Duplicate movement {field}: {duplicate}")
    return problems


# ----------------------------------------------------------
# Fact checks
# ----------------------------------------------------------

def check_facts(facts):
    """Check every fact has its fields, a short text, an https url and valid sections."""
    problems = []
    for index, fact in enumerate(facts):
        if not isinstance(fact, dict):
            problems.append(f"fact #{index + 1}: must be an object")
            continue
        label = fact["id"] if is_filled_string(fact.get("id")) else f"fact #{index + 1}"
        for field in FACT_TEXT_FIELDS:
            if not is_filled_string(fact.get(field)):
                problems.append(f"{label}: missing or empty '{field}'")
        if is_filled_string(fact.get("text")) and len(fact["text"]) > MAX_FACT_CHARACTERS:
            problems.append(f"{label}: text has {len(fact['text'])} characters (max {MAX_FACT_CHARACTERS})")
        if is_filled_string(fact.get("url")) and not fact["url"].startswith("https://"):
            problems.append(f"{label}: url should start with https://")
        sections = fact.get("sections")
        if not isinstance(sections, list) or not sections or any(s not in SECTIONS for s in sections):
            problems.append(f"{label}: sections must be a non-empty list from {SECTIONS}")
        if not isinstance(fact.get("adult_only"), bool):
            problems.append(f"{label}: adult_only must be true or false")
    for duplicate_id in find_duplicate_values(f.get("id") for f in facts if isinstance(f, dict)):
        problems.append(f"Duplicate fact id: {duplicate_id}")
    return problems


def check_unused_facts(facts_by_id, questions):
    """Flag facts that no card points to, so the fact bank holds only what is shown."""
    used_ids = {q.get("fact_id") for q in questions if isinstance(q, dict)}
    return [f"{fact_id}: no card uses this fact" for fact_id in facts_by_id if fact_id not in used_ids]


def check_repeated_facts(questions):
    """Flag facts shown on more than MAX_CARDS_PER_FACT cards, most repeated first."""
    uses = Counter(q.get("fact_id") for q in questions if isinstance(q, dict) and q.get("fact_id"))
    return [f"{fact_id}: on {count} cards (max {MAX_CARDS_PER_FACT})"
            for fact_id, count in uses.most_common() if count > MAX_CARDS_PER_FACT]


# ----------------------------------------------------------
# Question field checks
# ----------------------------------------------------------

def is_groups_card(question):
    """True for a Large Groups card (no level; a mode and ages instead)."""
    return question.get("section") == GROUPS_SECTION


def check_question_basics(question, label):
    """Check that every schema field is present and of the right type."""
    problems = []
    required = GROUPS_QUESTION_FIELDS if is_groups_card(question) else QUESTION_FIELDS
    for field in required:
        if field not in question:
            problems.append(f"{label}: missing '{field}'")
    for field in ("id", "category", "text", "fact_id", "framework", "source_id"):
        if field in question and not is_filled_string(question[field]):
            problems.append(f"{label}: '{field}' must be non-empty text")
    if question.get("section") not in SECTIONS:
        problems.append(f"{label}: section must be one of {SECTIONS}")
    if is_groups_card(question):
        problems += check_groups_fields(question, label)
    else:
        if question.get("level") not in LEVELS or isinstance(question.get("level"), bool):
            problems.append(f"{label}: level must be 1, 2 or 3")
        for field in ("mode", "ages"):
            if field in question:
                problems.append(f"{label}: '{field}' is only for Large Groups cards")
    if not isinstance(question.get("adult"), bool):
        problems.append(f"{label}: adult must be true or false")
    if question.get("type") not in CARD_TYPES:
        problems.append(f"{label}: type must be 'question' or 'dare'")
    if not isinstance(question.get("party"), bool):
        problems.append(f"{label}: party must be true or false")
    if not isinstance(question.get("nostalgic"), bool):
        problems.append(f"{label}: nostalgic must be true or false")
    return problems


def check_groups_fields(question, label):
    """Large Groups: no level, a known mode, ages from the three bands, always a
    question, and never 18+, party or nostalgic (whatever the other checks say)."""
    problems = []
    if "level" in question:
        problems.append(f"{label}: Large Groups cards have no level")
    if question.get("mode") not in GROUPS_MODES:
        problems.append(f"{label}: mode must be one of {GROUPS_MODES}")
    ages = question.get("ages")
    if (not isinstance(ages, list) or not ages or len(set(ages)) != len(ages)
            or any(age not in GROUPS_AGES for age in ages)):
        problems.append(f"{label}: ages must be a non-empty list from {GROUPS_AGES}, without repeats")
    if question.get("type") != "question":
        problems.append(f"{label}: Large Groups cards are always type 'question'")
    for flag in ("adult", "party", "nostalgic"):
        if question.get(flag) is not False:
            problems.append(f"{label}: Large Groups cards must have {flag} false")
    if "text_classic" in question:
        problems.append(f"{label}: Large Groups cards have no Classic wording")
    return problems


def check_groups_text(question, label):
    """Large Groups wording: child-safety words, and This or That cards that give a choice."""
    text = question.get("text")
    if not is_filled_string(text):
        return []
    lowered = text.lower()
    problems = []
    found = [word for word in GROUPS_BANNED_WORDS if re.search(r"\b" + re.escape(word) + r"\b", lowered)]
    if found:
        problems.append(f"{label}: Large Groups card uses {', '.join(found)} (child-safety list)")
    # A This or That card sends people to sides of the room, so it needs at least two
    # options joined by "or" ("Beach or mountains?", "Cats, dogs or fish?").
    if question.get("mode") == "this_or_that" and not re.search(r"\w[^?]*\bor\b\s+\w", text):
        problems.append(f"{label}: This or That card needs two or more clear options joined by 'or'")
    return problems


def check_question_id(question, label):
    """Check the id looks like 'ice-1-0001' and agrees with section and level
    (or, for Large Groups, 'grp-pair-0001' and agrees with the mode)."""
    if is_groups_card(question):
        match = GROUPS_ID_PATTERN.match(str(question.get("id", "")))
        if not match:
            return [f"{label}: Large Groups id must look like grp-pair-0001 (pop, pair, speed or this)"]
        if GROUPS_MODE_ID_PART.get(question.get("mode")) != match.group(1):
            return [f"{label}: id part '{match.group(1)}' doesn't match mode '{question.get('mode')}'"]
        return []
    match = QUESTION_ID_PATTERN.match(str(question.get("id", "")))
    if not match:
        return [f"{label}: id must look like ice-1-0001, date-2-0042, fri-3-0007 or bkd-1-0001"]
    prefix, level_text, _ = match.groups()
    problems = []
    if SECTION_ID_PREFIX.get(question.get("section")) != prefix:
        problems.append(f"{label}: id prefix '{prefix}' doesn't match section '{question.get('section')}'")
    if question.get("level") != int(level_text):
        problems.append(f"{label}: id level {level_text} doesn't match level {question.get('level')}")
    return problems


def check_placement_rules(question, label):
    """Check 18+ cards sit only in Dating levels 2-3, party cards only in Friends,
    and nostalgic cards only in Friends and never as party or 18+ cards."""
    problems = []
    if question.get("adult") is True:
        if question.get("section") not in ADULT_SECTIONS:
            problems.append(f"{label}: adult cards are only allowed in dating")
        elif question.get("level") not in ADULT_ALLOWED_LEVELS:
            problems.append(f"{label}: adult cards are only allowed in dating levels 2 and 3")
    if question.get("party") is True and question.get("section") not in PARTY_SECTIONS:
        problems.append(f"{label}: party cards are only allowed in friends")
    if question.get("nostalgic") is True:
        if question.get("section") not in NOSTALGIC_SECTIONS:
            problems.append(f"{label}: nostalgic cards are only allowed in friends")
        if question.get("party") is True or question.get("adult") is True:
            problems.append(f"{label}: nostalgic cards can't be party or 18+ cards")
    return problems


def check_text_rules(question, label):
    """Check the wording: open-ended questions and dares that aren't questions,
    plus the Party, Large Groups and Barkada Nights rules for those cards."""
    problems = []
    text = question.get("text")
    if not is_filled_string(text):
        return problems
    # Dares are instructions ("Do an impression..."), so only questions get the yes/no check.
    if question.get("type") == "question" and opens_like_yes_no(text):
        problems.append(f"{label}: opens like a yes/no question; rephrase to be open-ended")
    if question.get("type") == "dare" and text.rstrip().endswith("?"):
        problems.append(f"{label}: dare ends with '?'; is it really a question?")
    if question.get("party") is True:
        problems += check_party_wording(text, label)
    if is_groups_card(question):
        problems += check_groups_text(question, label)
    if question.get("section") == BARKADA_SECTION:
        problems += check_barkada_fields(question, label)
    return problems


def check_barkada_fields(question, label):
    """Barkada Nights: its own source, never 18+, party or nostalgic (the
    section's gate covers 18+), and an optional trend_year for cards that lean
    on a current trend, so stale ones can be found later."""
    problems = []
    if question.get("source_id") != BARKADA_SOURCE:
        problems.append(f"{label}: Barkada Nights cards use source '{BARKADA_SOURCE}'")
    for flag in ("adult", "party", "nostalgic"):
        if question.get(flag) is not False:
            problems.append(f"{label}: Barkada Nights cards must have {flag} false (the section's gate covers 18+)")
    trend_year = question.get("trend_year")
    if "trend_year" in question and (not isinstance(trend_year, int) or isinstance(trend_year, bool)
                                     or not 2000 <= trend_year <= 2100):
        problems.append(f"{label}: trend_year must be a year such as 2026")
    return problems


def barkada_review_warnings(questions):
    """Barkada cards that use a word on the review list (warnings only)."""
    warnings = []
    for index, question in enumerate(questions):
        if not isinstance(question, dict) or question.get("section") != BARKADA_SECTION:
            continue
        lowered = str(question.get("text", "")).lower()
        found = [word for word in BARKADA_REVIEW_WORDS if re.search(r"\b" + re.escape(word) + r"\b", lowered)]
        if found:
            warnings.append(f"{question_label(question, index)}: check the use of {', '.join(found)}")
    return warnings


def check_party_wording(text, label):
    """Party mode safety: flag drinking words other than 'take a sip'."""
    lowered = text.lower()
    found = [word for word in PARTY_BANNED_WORDS
             if re.search(r"\b" + re.escape(word) + r"\b", lowered)]
    if found:
        return [f"{label}: party card uses {', '.join(found)}; say 'take a sip' instead"]
    return []


def check_classic_wording(question, label):
    """Classic wording: only on party cards, on every party card that needs it,
    different from the Gentle text, free of the Gentle softeners, and within the
    safety floor (drinking words other than "drink"/"drinks" are still banned)."""
    classic = question.get("text_classic")
    text = question.get("text") if is_filled_string(question.get("text")) else ""
    is_party = question.get("party") is True
    if classic is None:
        if is_party and GENTLE_ONLY_PATTERN.search(text):
            return [f"{label}: party card needs a 'text_classic' (its text says sip, harmless or 'or passes')"]
        return []
    if not is_party:
        return [f"{label}: 'text_classic' is only for party cards"]
    if not is_filled_string(classic):
        return [f"{label}: 'text_classic' must be non-empty text"]
    problems = []
    lowered = classic.lower()
    if classic == text:
        problems.append(f"{label}: 'text_classic' is the same as 'text'; remove it")
    if GENTLE_ONLY_PATTERN.search(classic):
        problems.append(f"{label}: 'text_classic' still says sip, harmless or 'or passes'")
    banned = [word for word in PARTY_BANNED_WORDS if word not in CLASSIC_ALLOWED_WORDS]
    found = [word for word in banned + list(CLASSIC_BANNED_PHRASES)
             if re.search(r"\b" + re.escape(word) + r"\b", lowered)]
    if found:
        problems.append(f"{label}: 'text_classic' breaks the safety floor: {', '.join(found)}")
    if question.get("type") == "question" and opens_like_yes_no(classic):
        problems.append(f"{label}: 'text_classic' opens like a yes/no question")
    if question.get("type") == "dare" and classic.rstrip().endswith("?"):
        problems.append(f"{label}: 'text_classic' of a dare ends with '?'")
    return problems


def check_question_fact(question, label, facts_by_id):
    """Check the card's fact exists, is allowed in its section, is 18+ only on 18+
    cards, and (on Party cards) follows the Party wording rule too. A card
    without a fact is fine: its footnote shows just the source link."""
    if "fact_id" not in question:
        return []
    fact = facts_by_id.get(question.get("fact_id"))
    if fact is None:
        return [f"{label}: fact_id '{question.get('fact_id')}' is not in facts.json"]
    problems = []
    if question.get("section") not in fact.get("sections", []):
        problems.append(f"{label}: fact '{fact['id']}' isn't allowed in section '{question.get('section')}'")
    if fact.get("adult_only") is True and question.get("adult") is not True:
        problems.append(f"{label}: 18+ fact '{fact['id']}' is on a card that isn't 18+")
    if question.get("party") is True and is_filled_string(fact.get("text")):
        problems += check_party_wording(fact["text"], f"{label} (fact '{fact['id']}')")
    return problems


def check_question_rules(question, label, sources_by_id, facts_by_id):
    """Check the content rules: placement, wording, the fact, and that the source and framework agree."""
    problems = check_placement_rules(question, label) + check_text_rules(question, label)
    problems += check_classic_wording(question, label)
    problems += check_question_fact(question, label, facts_by_id)
    source = sources_by_id.get(question.get("source_id"))
    if source is None:
        problems.append(f"{label}: source_id '{question.get('source_id')}' is not in sources.json")
    elif question.get("framework") != source.get("framework"):
        expected_framework = source.get("framework")
        problems.append(f"{label}: framework '{question.get('framework')}' doesn't match its source ('{expected_framework}')")
    return problems


def check_questions(questions, sources_by_id, facts_by_id):
    """Run every per-question check and the unique-id check."""
    problems = []
    for index, question in enumerate(questions):
        if not isinstance(question, dict):
            problems.append(f"question #{index + 1}: must be an object")
            continue
        label = question_label(question, index)
        problems += check_question_basics(question, label)
        problems += check_question_id(question, label)
        problems += check_question_rules(question, label, sources_by_id, facts_by_id)
    for duplicate_id in find_duplicate_values(q.get("id") for q in questions if isinstance(q, dict)):
        problems.append(f"Duplicate question id: {duplicate_id}")
    return problems


# ----------------------------------------------------------
# Duplicate text checks
# ----------------------------------------------------------

def check_duplicate_texts(questions):
    """Flag exact duplicates and near-duplicates by question text. Large Groups
    is played in a different room with a different crowd, so a Groups card may
    echo a card from another section; within Groups, duplicates still count."""
    problems = []
    for entries in (texts_of(questions, groups=False), texts_of(questions, groups=True)):
        ids_by_text = defaultdict(list)
        for question_id, text in entries:
            ids_by_text[text].append(question_id)
        for ids in ids_by_text.values():
            if len(ids) > 1:
                problems.append(f"Exact duplicate text: {', '.join(ids)}")
        word_sets = [(question_id, text, set(text.split())) for question_id, text in entries]
        for (id_a, text_a, words_a), (id_b, text_b, words_b) in combinations(word_sets, 2):
            if text_a != text_b and word_overlap(words_a, words_b) > NEAR_DUPLICATE_THRESHOLD:
                problems.append(f"Near-duplicate: {id_a} and {id_b}")
    return problems


def texts_of(questions, groups):
    """(label, normalised text) for the Large Groups cards, or for all the others."""
    entries = []
    for index, question in enumerate(questions):
        if (isinstance(question, dict) and is_filled_string(question.get("text"))
                and is_groups_card(question) == groups):
            entries.append((question_label(question, index), normalise_text(question["text"])))
    return entries


# ----------------------------------------------------------
# Report
# ----------------------------------------------------------

def print_counts(questions):
    """Print a table of cards per section and level, split into the kinds that matter:
    18+ cards (Dating), party and nostalgic cards (Friends), and dares."""
    totals, adult, party, dares, nostalgic = Counter(), Counter(), Counter(), Counter(), Counter()
    for question in questions:
        if isinstance(question, dict):
            key = (question.get("section"), question.get("level"))
            totals[key] += 1
            adult[key] += question.get("adult") is True
            party[key] += question.get("party") is True
            dares[key] += question.get("type") == "dare"
            nostalgic[key] += question.get("nostalgic") is True
    print("Card counts (total / 18+ / party / nostalgic / dares):")
    for section in LEVELLED_SECTIONS:
        cells = [f"L{level}: {totals[(section, level)]:>4} / {adult[(section, level)]:>3} / "
                 f"{party[(section, level)]:>3} / {nostalgic[(section, level)]:>3} / "
                 f"{dares[(section, level)]:>3}" for level in LEVELS]
        print(f"  {section:<11} " + "   ".join(cells))
    print_groups_counts(questions)
    print(f"  Total: {len(questions)}")
    classic_count = sum(1 for question in questions if isinstance(question, dict) and "text_classic" in question)
    print(f"  Party cards with Classic wording: {classic_count}")
    fact_count = sum(1 for question in questions if isinstance(question, dict) and question.get("fact_id"))
    print(f"  Cards with a research fact: {fact_count} (the rest show only their source)")


def print_groups_counts(questions):
    """Print Large Groups cards per mode, and how many suit each age band."""
    groups = [q for q in questions if isinstance(q, dict) and is_groups_card(q)]
    if not groups:
        print("  groups      (no cards yet)")
        return
    for mode in GROUPS_MODES:
        in_mode = [q for q in groups if q.get("mode") == mode]
        ages = "   ".join(f"{age}: {sum(age in (q.get('ages') or []) for q in in_mode):>3}" for age in GROUPS_AGES)
        print(f"  groups      {mode:<13} {len(in_mode):>4}   {ages}")


def main():
    """Load the data files, run every check, print a report and set the exit code."""
    if len(sys.argv) > 1:
        questions_paths = [Path(arg).resolve() for arg in sys.argv[1:]]
    else:
        questions_paths = [QUESTIONS_PATH]
    sources = load_json_list(SOURCES_PATH)
    facts = load_json_list(FACTS_PATH)
    frameworks = load_json_list(FRAMEWORKS_PATH)
    movements = load_json_list(MOVEMENTS_PATH)
    questions = [question for path in questions_paths for question in load_json_list(path)]
    print(f"Checking {', '.join(path.name for path in questions_paths)}")
    sources_by_id = {s["id"]: s for s in sources if isinstance(s, dict) and is_filled_string(s.get("id"))}
    facts_by_id = {f["id"]: f for f in facts if isinstance(f, dict) and is_filled_string(f.get("id"))}

    print(f"Sources: {len(sources)}   Facts: {len(facts)}   Frameworks: {len(frameworks)}   Movements: {len(movements)}")
    print_counts(questions)

    problems = check_sources(sources)
    problems += check_facts(facts)
    problems += check_frameworks(frameworks, sources, questions)
    problems += check_movements(movements)
    problems += check_questions(questions, sources_by_id, facts_by_id)
    problems += check_unused_facts(facts_by_id, questions)
    problems += check_repeated_facts(questions)
    problems += check_duplicate_texts(questions)

    review = barkada_review_warnings(questions)
    if review:
        print(f"\nReview ({len(review)}, warnings only; validation still passes):")
        for warning in review:
            print(f"  - {warning}")

    if problems:
        print(f"\n{len(problems)} problem(s) found:")
        for problem in problems:
            print(f"  - {problem}")
        sys.exit(1)
    print("\nOK: no problems found.")


if __name__ == "__main__":
    main()
