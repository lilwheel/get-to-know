// ==========================================================
// Shuffler
// Keeps one shuffled pool of cards per section, level and kind:
//   general - normal cards
//   adult   - 18+ cards, mixed in at a fixed rate when the 18+ switch is on
//   party   - Party mode cards, dealt instead of general ones when Party mode is on
//   nostalgic - "We go way back" cards (Friends), mixed in at a fixed rate
//               when that switch is on
// Cards are dealt without repeats. When a general or party pool runs out
// it is reshuffled, and the card just shown is kept from coming straight
// back. An 18+ or nostalgic pool is never reshuffled: once its cards are
// used up, that level deals normal cards only, until Reset. Cards already
// seen (saved from an earlier visit) start outside their pool. Each kind
// only works in the section whose toggle it belongs to (see
// sectionHasToggle in config.js).
//
// Mixed-in rate: at a level listed in the switch's oneInEveryByLevel in
// CONFIG (say 1 in 3), cards are dealt in blocks of 3 with exactly one
// 18+ (or nostalgic) card in a random spot in each block. The other cards
// come from the main pool: general, or party in Party mode. See "Mixed-in
// cards" below.
// ==========================================================

import { CONFIG, sectionHasToggle } from './config.js';
import { debugLog } from './debug.js';

// ----------------------------------------------------------
// Public: create a shuffler
// ----------------------------------------------------------

// Build a shuffler over all questions. seenIds lists cards already shown.
// Dealing takes `options`: { includeAdult, partyMode, wayBack }, each true or
// false, and optionally `matches`, a test a card must pass to be dealt (Large
// Groups uses it for the chosen modes, age and online setting).
export function createShuffler(questions, seenIds = []) {
  const state = {
    questionsByPool: groupByPool(questions),
    questionsById: new Map(questions.map((question) => [question.id, question])),
    seenIds: new Set(),
    dealtButNotShownIds: new Set(),
    lastShownIdByPool: new Map(),
    pools: new Map(),
    // One mixed-in rate plan per kind, section and level, created when first needed.
    mixPlans: new Map(),
  };
  seenIds.filter((id) => state.questionsById.has(id)).forEach((id) => state.seenIds.add(id));
  fillAllPools(state);

  return {
    dealNext: (section, level, options) => dealNext(state, section, level, options),
    putBack: (question) => putBack(state, question),
    markShown: (question) => markShown(state, question),
    takeOut: (question) => takeOut(state, question),
    findById: (id) => state.questionsById.get(id) || null,
    getSeenIds: () => [...state.seenIds],
    cardsLeft: (section, level, options) => cardsLeft(state, section, level, options),
    reset: () => resetAll(state),
  };
}

// ----------------------------------------------------------
// Building pools
// ----------------------------------------------------------

// The name of a pool, e.g. "dating-2-general", "dating-2-adult", "friends-1-party",
// "friends-1-nostalgic" or "groups-all-general". Sections without levels
// (Large Groups) keep all their cards in one "all" pool per kind.
function poolKey(section, level, kind) {
  return `${section}-${level ?? 'all'}-${kind}`;
}

// The kind of pool a question belongs to.
function kindOf(question) {
  if (question.adult === true) {
    return 'adult';
  }
  if (question.party === true) {
    return 'party';
  }
  if (question.nostalgic === true) {
    return 'nostalgic';
  }
  return 'general';
}

// The name of the pool a question belongs to.
function poolKeyOf(question) {
  return poolKey(question.section, question.level, kindOf(question));
}

// Index every question by its pool once, so dealing never scans the whole bank.
function groupByPool(questions) {
  const questionsByPool = new Map();
  for (const question of questions) {
    const key = poolKeyOf(question);
    if (!questionsByPool.has(key)) {
      questionsByPool.set(key, []);
    }
    questionsByPool.get(key).push(question);
  }
  return questionsByPool;
}

// Fill every pool with its unseen questions in a random order.
function fillAllPools(state) {
  for (const [key, questions] of state.questionsByPool) {
    const unseen = questions.filter((question) => !state.seenIds.has(question.id));
    state.pools.set(key, shuffle(unseen));
  }
}

// Return a shuffled copy of a list (Fisher–Yates: every order equally likely).
function shuffle(list) {
  const shuffled = [...list];
  for (let index = shuffled.length - 1; index > 0; index -= 1) {
    const swapIndex = Math.floor(Math.random() * (index + 1));
    [shuffled[index], shuffled[swapIndex]] = [shuffled[swapIndex], shuffled[index]];
  }
  return shuffled;
}

// ----------------------------------------------------------
// Dealing
// ----------------------------------------------------------

// Take the next card for a section and level. If a mixed-in kind (18+ or
// nostalgic) is on here and this spot in its current block is its spot,
// deal one of its cards if any are left; otherwise deal from the main pool
// (general, or party in Party mode), reshuffling it first if it has run
// out. Returns null only if there are no cards at all.
function dealNext(state, section, level, options) {
  const mixKind = activeMixKind(section, level, options);
  const plan = mixKind === null ? null : getMixPlan(state, mixKind, section, level);
  const wantsMixed = plan !== null && takeNextSlot(plan);
  const mixPool = mixKind === null ? [] : poolOf(state, section, level, mixKind);

  let question;
  if (wantsMixed && mixPool.length > 0) {
    question = mixPool.pop();
  } else {
    question = dealFromMainPool(state, section, level, options);
  }
  if (question === null) {
    return null;
  }
  state.dealtButNotShownIds.add(question.id);
  if (plan !== null) {
    recordPlannedDeal(plan, question, section, level);
  }
  return question;
}

// Deal one card from the main pool: the next one that passes options.matches
// (any card, if there's no test). If none is left, reshuffle first. Null if
// no card in the pool passes at all (e.g. a Large Groups setup with no cards).
function dealFromMainPool(state, section, level, options) {
  const key = mainPoolKey(state, section, level, options);
  const matches = options.matches || (() => true);
  if (key === null || !state.questionsByPool.get(key).some(matches)) {
    return null;
  }
  let index = lastMatchingIndex(state.pools.get(key), matches);
  if (index === -1) {
    reshufflePool(state, key, matches);
    index = lastMatchingIndex(state.pools.get(key), matches);
  }
  if (index === -1) {
    // Every matching card is already lined up in the stack (a tiny setup),
    // so allow a repeat rather than dealing a card that doesn't match.
    return pickRandom(state.questionsByPool.get(key).filter(matches));
  }
  return state.pools.get(key).splice(index, 1)[0];
}

// Any one item of a list, at random.
function pickRandom(list) {
  return list[Math.floor(Math.random() * list.length)];
}

// The last card in a pool that passes the test (cards are dealt from the
// end), or -1. Cards that don't pass stay where they are for later.
function lastMatchingIndex(pool, matches) {
  for (let index = pool.length - 1; index >= 0; index -= 1) {
    if (matches(pool[index])) {
      return index;
    }
  }
  return -1;
}

// The cards of one kind left to deal at a section and level (empty if there are none).
function poolOf(state, section, level, kind) {
  return state.pools.get(poolKey(section, level, kind)) || [];
}

// True if a pool has any cards at all (seen or not).
function poolHasCards(state, key) {
  return (state.questionsByPool.get(key) || []).length > 0;
}

// The pool normal dealing uses: party in Party mode (only in the party
// section, and only if that level has party cards), otherwise general.
// Null if neither has any cards.
function mainPoolKey(state, section, level, options) {
  const partyKey = poolKey(section, level, 'party');
  if (options.partyMode === true && sectionHasToggle(section, 'party') && poolHasCards(state, partyKey)) {
    return partyKey;
  }
  const generalKey = poolKey(section, level, 'general');
  return poolHasCards(state, generalKey) ? generalKey : null;
}

// How many cards are left to deal for a section and level before a
// reshuffle (used in debug logs), counting mixed-in cards when they're on.
function cardsLeft(state, section, level, options) {
  const mainKey = mainPoolKey(state, section, level, options);
  const matches = options.matches || (() => true);
  let total = mainKey === null ? 0 : state.pools.get(mainKey).filter(matches).length;
  const mixKind = activeMixKind(section, level, options);
  if (mixKind !== null) {
    total += poolOf(state, section, level, mixKind).length;
  }
  return total;
}

// ----------------------------------------------------------
// Mixed-in cards (18+ in Dating, nostalgic in Friends)
// A plan per kind, section and level counts the cards dealt there while
// the switch is on, and picks one random spot per block for the mixed-in
// card. A card that is put back (lined up but never shown) comes off the
// count, so changing level or flipping a switch doesn't throw the rate off.
// ----------------------------------------------------------

// Each mixed-in kind: its switch in CONFIG.toggles, the dealing option that
// says it's on, and the debug log name and count labels.
const MIX_KINDS = {
  adult: { toggle: 'adult', option: 'includeAdult', logName: '18+ rate', mixedLabel: 'adult', otherLabel: 'regular' },
  nostalgic: { toggle: 'wayBack', option: 'wayBack', logName: 'Way back mix', mixedLabel: 'nostalgic', otherLabel: 'normal' },
};

// The kind mixed in here, or null: its switch is on, this is the switch's
// section, and this level has a rate in CONFIG. The kinds live in different
// sections, so at most one is ever active.
function activeMixKind(section, level, options) {
  const kind = Object.keys(MIX_KINDS).find((name) => {
    const { toggle, option } = MIX_KINDS[name];
    const rate = CONFIG.toggles[toggle].oneInEveryByLevel[level];
    return options[option] === true && sectionHasToggle(section, toggle) && rate > 0;
  });
  return kind === undefined ? null : kind;
}

// The name of a plan, e.g. "adult-dating-3" or "nostalgic-friends-1".
function mixPlanKey(kind, section, level) {
  return `${kind}-${section}-${level}`;
}

// The plan for a kind, section and level, made the first time it's needed.
function getMixPlan(state, kind, section, level) {
  const key = mixPlanKey(kind, section, level);
  if (!state.mixPlans.has(key)) {
    state.mixPlans.set(key, {
      kind,
      blockSize: CONFIG.toggles[MIX_KINDS[kind].toggle].oneInEveryByLevel[level],
      dealtCount: 0,           // cards dealt here so far (minus any put back)
      mixedSpotByBlock: [],    // for each block, which spot (0 to blockSize - 1) is mixed in
      plannedIds: new Set(),   // cards dealt under this plan and not yet put back
      mixedDealt: 0,
      otherDealt: 0,
    });
  }
  return state.mixPlans.get(key);
}

// Move to the next spot in the plan and say whether it's the mixed-in spot.
function takeNextSlot(plan) {
  const blockIndex = Math.floor(plan.dealtCount / plan.blockSize);
  if (plan.mixedSpotByBlock[blockIndex] === undefined) {
    plan.mixedSpotByBlock[blockIndex] = Math.floor(Math.random() * plan.blockSize);
  }
  const spotInBlock = plan.dealtCount % plan.blockSize;
  plan.dealtCount += 1;
  return spotInBlock === plan.mixedSpotByBlock[blockIndex];
}

// Count a card dealt under a plan, and log the running totals.
function recordPlannedDeal(plan, question, section, level) {
  plan.plannedIds.add(question.id);
  if (kindOf(question) === plan.kind) {
    plan.mixedDealt += 1;
  } else {
    plan.otherDealt += 1;
  }
  const { logName, mixedLabel, otherLabel } = MIX_KINDS[plan.kind];
  debugLog(logName, { section, level, [mixedLabel]: plan.mixedDealt, [otherLabel]: plan.otherDealt });
}

// Undo the count for a card that was put back, so the plan steps back one spot.
function unrecordPlannedDeal(state, question) {
  for (const plan of state.mixPlans.values()) {
    if (plan.plannedIds.has(question.id)) {
      plan.plannedIds.delete(question.id);
      plan.dealtCount -= 1;
      if (kindOf(question) === plan.kind) {
        plan.mixedDealt -= 1;
      } else {
        plan.otherDealt -= 1;
      }
    }
  }
}

// ----------------------------------------------------------
// Reshuffling
// ----------------------------------------------------------

// Refill a pool that has no matching cards left: every card that passes
// `matches` becomes unseen again, except cards already dealt into the stack.
// Cards that don't match (Large Groups cards for other modes or ages) keep
// their place: unseen ones stay in the pool, seen ones stay seen. The last
// card shown goes to the bottom so it doesn't come straight back.
function reshufflePool(state, key, matches = () => true) {
  const matching = state.questionsByPool.get(key).filter(matches);
  matching.forEach((question) => state.seenIds.delete(question.id));
  let recycled = matching.filter((question) => !state.dealtButNotShownIds.has(question.id));
  // Tiny pools can have every card already dealt; then allow repeats.
  if (recycled.length === 0) {
    recycled = matching;
  }
  // Nothing matching is left in the pool (that's why it's reshuffling), so
  // what's there is unseen non-matching cards; keep them alongside.
  let refill = shuffle([...state.pools.get(key), ...recycled]);
  moveLastShownToBottom(refill, state.lastShownIdByPool.get(key));
  state.pools.set(key, refill);
  debugLog('Pool reshuffled', { pool: key, cards: refill.length });
}

// Cards are dealt from the end of the list, so index 0 is dealt last.
function moveLastShownToBottom(pool, lastShownId) {
  const index = pool.findIndex((question) => question.id === lastShownId);
  if (index > 0) {
    const [lastShown] = pool.splice(index, 1);
    pool.unshift(lastShown);
  }
}

// ----------------------------------------------------------
// Returning and recording cards
// ----------------------------------------------------------

// Return a dealt card that was never shown, so it's dealt next time instead.
function putBack(state, question) {
  if (!state.dealtButNotShownIds.has(question.id)) {
    return;
  }
  state.dealtButNotShownIds.delete(question.id);
  state.pools.get(poolKeyOf(question)).push(question);
  unrecordPlannedDeal(state, question);
}

// Take a specific card out of its pool, so it won't be dealt this time
// round. Used for the saved card that resumes on top after a reload.
function takeOut(state, question) {
  const pool = state.pools.get(poolKeyOf(question));
  const index = pool.indexOf(question);
  if (index !== -1) {
    pool.splice(index, 1);
  }
}

// Record that a card reached the top of the stack.
function markShown(state, question) {
  state.dealtButNotShownIds.delete(question.id);
  state.seenIds.add(question.id);
  state.lastShownIdByPool.set(poolKeyOf(question), question.id);
}

// Forget everything seen and reshuffle every pool from scratch.
function resetAll(state) {
  state.seenIds.clear();
  state.dealtButNotShownIds.clear();
  state.lastShownIdByPool.clear();
  state.mixPlans.clear();
  fillAllPools(state);
}
