// ==========================================================
// App entry point
// Loads the data once, then runs the three screens: the start screen
// (pick a section), the page screen (About and Movements, js/pages.js) and
// the card screen (the stack, level controls,
// Back/Next, Save, the big view, and the section's gated switches: 18+ in
// Dating; Party mode, 18+ wording and We go way back in Friends &
// Teammates). Large Groups opens its setup form first (js/groups.js) and
// has no levels; Barkada Nights (in the More area) asks its 18+ gate first
// and has a Rate this link. Remembers your place between visits.
// ==========================================================

import { isBigViewOpen, openBigView, updateBigView } from './big-view.js';
import { canvasToPngBlob, cardImageFontsReady, drawCardImage, loadCardImageFonts } from './card-image.js';
import { CONFIG, sectionHasToggle } from './config.js';
import { createCardStack } from './cards.js';
import { debugLog } from './debug.js';
import { askToConfirm, isDialogOpen } from './dialog.js';
import { playCardChangeFeedback } from './feedback.js';
import {
  describeMode, groupsCardMatcher, loadGroupsSetup, openGroupsSetup, startCardTimer, stopCardTimer,
} from './groups.js';
import { closePage, openPage, pageIdFromUrl } from './pages.js';
import { saveImage } from './save.js';
import { createShuffler } from './shuffler.js';
import { clearSaved, loadSaved, save } from './storage.js';
import { applyTheme, changeScreenWithFade } from './theme.js';
import { readCssDurationMs, wait } from './timing.js';

// ----------------------------------------------------------
// Setup: page elements and the current session
// ----------------------------------------------------------
const elements = {
  startScreen: document.getElementById('start-screen'),
  cardScreen: document.getElementById('card-screen'),
  sectionChoices: document.getElementById('section-choices'),
  resetButton: document.getElementById('reset-button'),
  moreButton: document.getElementById('more-button'),
  moreArea: document.getElementById('more-area'),
  moreChoices: document.getElementById('more-choices'),
  pageBackButton: document.getElementById('page-back-button'),
  homeButton: document.getElementById('home-button'),
  sectionTitle: document.getElementById('section-title'),
  cardToolbar: document.querySelector('.card-toolbar'),
  toggleSetting: document.getElementById('toggle-setting'),
  groupsSettingsButton: document.getElementById('groups-settings-button'),
  rateButton: document.getElementById('rate-button'),
  levelControls: document.querySelector('.level-controls'),
  modeChip: document.getElementById('groups-mode-chip'),
  switchTemplate: document.getElementById('switch-template'),
  cardStack: document.getElementById('card-stack'),
  cardAnnouncer: document.getElementById('card-announcer'),
  shallowerButton: document.getElementById('shallower-button'),
  deeperButton: document.getElementById('deeper-button'),
  levelIndicator: document.getElementById('level-indicator'),
  levelDots: document.querySelectorAll('.level-dot'),
  levelName: document.getElementById('level-name'),
  backButton: document.getElementById('back-button'),
  nextButton: document.getElementById('next-button'),
  saveButton: document.getElementById('save-button'),
  bigViewButton: document.getElementById('big-view-button'),
  toast: document.getElementById('toast'),
  errorMessage: document.getElementById('error-message'),
};

// Shown if a section and level has no questions at all (with the section's
// own emptyText, if it has one: Large Groups).
const EMPTY_CARD = {
  id: 'empty',
  type: 'question',
  text: 'No questions here yet. Try another level.',
  factText: '',
  factCitation: '',
  factUrl: '',
  sourceName: '',
  sourceUrl: '',
  canPass: false,
  isParty: false,
  isAdult: false,
};

const session = {
  shuffler: null,
  sourcesById: new Map(),
  factsById: new Map(),
  section: null,
  level: CONFIG.lowestLevel,
  // Gated switches confirmed in this tab, by name ('adult', 'party',
  // 'adultWording', 'wayBack').
  // Each one only counts in its own section; see isToggleOnHere().
  toggles: { adult: false, party: false, adultWording: false, wayBack: false },
  // Large Groups: size, age, online and modes, from its setup form.
  groupsSetup: null,
  history: [],          // every card dealt this visit, in order; null = no question
  currentPosition: 0,   // which entry of history is on top
  cardStack: null,
  isFirstCardOfVisit: true,
  // True if the open page was reached from another screen, not a direct link
  pageOpenedFromHome: false,
};

// ----------------------------------------------------------
// Data loading
// ----------------------------------------------------------

// Fetch every card file, the sources and the facts together. The card files
// are merged into one list; each file must be a list for the merge to work.
async function loadAllData() {
  const [sources, facts, ...cardLists] = await Promise.all([
    loadJsonFile(CONFIG.sourcesUrl),
    loadJsonFile(CONFIG.factsUrl),
    ...CONFIG.questionFileUrls.map(loadJsonFile),
  ]);
  const allAreLists = [sources, facts, ...cardLists].every(Array.isArray);
  return allAreLists ? { sources, facts, questions: cardLists.flat() } : null;
}

// Fetch one JSON file and return its contents, with a clear error if it fails.
async function loadJsonFile(url) {
  let response;
  try {
    // 'no-cache' asks the server whether the file changed (cheap when it hasn't),
    // so an updated question bank shows up straight after a release.
    response = await fetch(url, { cache: 'no-cache' });
  } catch {
    // fetch itself fails when offline, or when the page is opened as a file.
    throw new Error(`Couldn't load ${url}. Check your connection, or open the app through a web server.`);
  }
  if (!response.ok) {
    throw new Error(`Couldn't load ${url}. Check that the file exists.`);
  }
  try {
    return await response.json();
  } catch {
    throw new Error(`Couldn't read ${url}. Check that it is valid JSON.`);
  }
}

// Combine a question with its fact and source into what a card needs to display.
// A missing fact or source just leaves that part of the footnote out.
function buildCardContent(question) {
  if (question === null) {
    const emptyText = session.section ? CONFIG.sections[session.section].emptyText : undefined;
    return emptyText ? { ...EMPTY_CARD, text: emptyText } : EMPTY_CARD;
  }
  const fact = session.factsById.get(question.fact_id);
  const source = session.sourcesById.get(question.source_id);
  // Party cards with Classic wording show it while "Include 18+ wording" is on.
  const useClassicWording = isToggleOnHere('adultWording') && typeof question.text_classic === 'string';
  return {
    id: question.id,
    type: question.type,
    text: useClassicWording ? question.text_classic : question.text,
    factText: fact ? fact.text : '',
    factCitation: fact ? fact.citation : '',
    factUrl: fact ? fact.url : '',
    // An original card (a source marked "original", with no page to link)
    // gets no footnote at all
    sourceName: source && !source.original ? source.name : '',
    sourceUrl: source && !source.original ? source.url : '',
    canPass: CONFIG.sections[question.section].hasPassButton,
    // The line under a dare ("Whole table"), or none in sections that set ''
    dareWho: CONFIG.sections[question.section].dareWho ?? CONFIG.cardLabels.dareWho,
    isParty: question.party === true,
    isAdult: question.adult === true,
    // Large Groups: mode name, time for the group size, instruction, timer
    ...(question.mode ? describeMode(question.mode, session.groupsSetup.size) : {}),
  };
}

// What screen readers hear for a card: Party, 18+ and dare cards say so,
// and dares say who does them, so the difference isn't only visual.
function describeForScreenReader(card) {
  const { dare, party, adult } = CONFIG.cardLabels;
  if (card.modeName) {
    return `${card.modeName}, ${card.timeText}. ${card.text} ${card.instruction}`;
  }
  let prefix = '';
  if (card.isParty) {
    prefix = `${party}. `;
  } else if (card.isAdult) {
    prefix = `${adult}. `;
  }
  if (card.type !== 'dare') {
    return `${prefix}${card.text}`;
  }
  return card.dareWho ? `${prefix}${dare}: ${card.text} ${card.dareWho}.` : `${prefix}${dare}: ${card.text}`;
}

// ----------------------------------------------------------
// Saved place
// ----------------------------------------------------------

// Remember which screen, section, level and card you're on.
function savePlace(screen) {
  const currentQuestion = session.history[session.currentPosition];
  save(CONFIG.storageKeys.place, {
    screen,
    section: session.section,
    level: session.level,
    currentCardId: currentQuestion ? currentQuestion.id : null,
  });
}

// Record that you're on the start screen, keeping the saved section,
// level and card so choosing that section again resumes it.
function saveStartScreenVisit() {
  const place = loadPlace();
  if (place !== null) {
    save(CONFIG.storageKeys.place, { ...place, screen: 'start' });
  }
}

// Read the saved place, ignoring anything that doesn't make sense. A section
// without levels (Large Groups) saves its level as null.
function loadPlace() {
  const place = loadSaved(CONFIG.storageKeys.place, null);
  const isValid = place !== null
    && Object.hasOwn(CONFIG.sections, place.section)
    && (sectionUsesLevels(place.section) ? Number.isInteger(place.level) : place.level === null);
  return isValid ? place : null;
}

// False for sections with modes instead of levels (Large Groups).
function sectionUsesLevels(section) {
  return CONFIG.sections[section].usesLevels !== false;
}

// ----------------------------------------------------------
// Dealing cards for the stack
// ----------------------------------------------------------

// The card at a position in this visit. Positions past the end are
// dealt from the shuffler at the current level.
function getCardAt(position) {
  while (session.history.length <= position) {
    const question = session.shuffler.dealNext(session.section, session.level, dealOptions());
    session.history.push(question);
  }
  return buildCardContent(session.history[position]);
}

// Drop cards lined up after a position and return unshown ones to their pool.
// Reversed so the pool deals them again in their original order.
function forgetCardsAfter(position) {
  const droppedQuestions = session.history.splice(position + 1);
  droppedQuestions.reverse().forEach((question) => {
    if (question !== null) {
      session.shuffler.putBack(question);
    }
  });
}

// Beta feedback: the Rate this link is shown only in the listed sections,
// and only once a form link is set in CONFIG.feedback.
function canRateSection(section) {
  const { formUrl, sections } = CONFIG.feedback;
  return Boolean(formUrl) && sections.includes(section);
}

// The card ids Rate this was tapped on, kept in localStorage for the tick.
function ratedCardIds() {
  const ids = loadSaved(CONFIG.feedback.storageKey, []);
  return Array.isArray(ids) ? ids : [];
}

// Point Rate this at the card on top and show whether it's been rated.
function updateRateButton(question) {
  const button = elements.rateButton;
  if (!canRateSection(session.section) || question === null) {
    button.hidden = true;
    button.removeAttribute('href');
    return;
  }
  const { formUrl, cardIdPlaceholder, label, ratedLabel, hint } = CONFIG.feedback;
  const isRated = ratedCardIds().includes(question.id);
  button.hidden = false;
  button.href = formUrl.replace(cardIdPlaceholder, encodeURIComponent(question.id));
  button.dataset.cardId = question.id;
  button.classList.toggle('is-rated', isRated);
  button.querySelector('.rate-button__tick').hidden = !isRated;
  button.querySelector('.rate-button__label').textContent = isRated ? ratedLabel : label;
  button.setAttribute('aria-label', `${isRated ? `${ratedLabel}. ${label} again` : label} (${hint})`);
}

// Tapping the link remembers the card, so it shows a tick next time.
function markCardRated() {
  const cardId = elements.rateButton.dataset.cardId;
  if (!cardId) {
    return;
  }
  const ids = ratedCardIds();
  if (!ids.includes(cardId)) {
    save(CONFIG.feedback.storageKey, [...ids, cardId]);
  }
  updateRateButton(session.history[session.currentPosition] ?? null);
}

// A card settled on top: record it, save progress, give feedback, log it.
function handleCardShown(position) {
  session.currentPosition = position;
  const question = session.history[position];
  if (question !== null) {
    session.shuffler.markShown(question);
    save(CONFIG.storageKeys.seenIds, session.shuffler.getSeenIds());
  }
  savePlace('cards');
  elements.cardAnnouncer.textContent = describeForScreenReader(buildCardContent(question));
  elements.backButton.disabled = position === 0;
  // The "no questions here" card has nothing worth saving or enlarging
  elements.saveButton.disabled = question === null;
  elements.bigViewButton.disabled = question === null;
  if (!session.isFirstCardOfVisit) {
    playCardChangeFeedback();
  }
  session.isFirstCardOfVisit = false;
  if (CONFIG.sections[session.section].setupForm) {
    showGroupsCard(question);
  }
  updateRateButton(question);
  if (isBigViewOpen()) {
    updateBigView(bigViewCard(question), topCardElement());
  }
  debugLog('Card shown', {
    section: session.section,
    level: question ? question.level : session.level,
    cardId: question ? question.id : EMPTY_CARD.id,
    party: question ? question.party === true : false,
    cardsLeftInPool: session.shuffler.cardsLeft(session.section, session.level, dealOptions()),
  });
}

// What the big view shows for a card: the words on screen (the wording a
// card was dealt in), and in Large Groups its mode, time and instruction.
function bigViewCard(question) {
  const content = buildCardContent(question);
  return {
    text: shownText(content),
    modeLine: modeLabel(content),
    instruction: content.instruction || '',
  };
}

// The card element on top of the stack.
function topCardElement() {
  return elements.cardStack.querySelector('.card[data-depth="0"]');
}

// The words on the top card. A wording change (18+ wording) only applies
// from the next card, so the card on top may still show the other wording.
function shownText(content) {
  const questionElement = topCardElement()?.querySelector('.card__question');
  return questionElement ? questionElement.textContent : content.text;
}

// Large Groups: "Pair Share · about 2 min" (empty for other sections).
function modeLabel(content) {
  return content.modeName ? `${content.modeName} · ${content.timeText}` : '';
}

// The magnifier: show the card on top full-screen.
function showBigView() {
  const question = session.history[session.currentPosition];
  if (question === null || question === undefined) {
    return;
  }
  openBigView(bigViewCard(question), topCardElement());
}

// Large Groups: the mode chip above the card says the top card's mode and
// time, and its timer (if it has one) starts from the beginning.
function showGroupsCard(question) {
  updateModeChip(question);
  const timerElement = topCardElement()?.querySelector('.card__timer');
  startCardTimer(timerElement, question ? question.mode : null);
}

// Large Groups: the chip above the card, e.g. "Pair Share · about 2 min".
function updateModeChip(question) {
  const label = modeLabel(buildCardContent(question));
  elements.modeChip.textContent = label;
  elements.modeChip.hidden = label === '';
}

// ----------------------------------------------------------
// Levels
// ----------------------------------------------------------

// Move up (+1) or down (-1) one level. The card showing stays;
// the next card comes from the new level.
function changeLevel(step) {
  const newLevel = clampLevel(session.level + step);
  if (newLevel === session.level) {
    return;
  }
  session.level = newLevel;
  updateLevelDisplay();
  savePlace('cards');
  session.cardStack.refreshUpcoming();
  debugLog('Level changed', { section: session.section, level: newLevel });
}

// A level's name: the section's own (Barkada Nights: Kanal, Kanalers,
// Kanalest) or the usual Light, Personal, Deep.
function levelNameFor(section, level) {
  const sectionNames = CONFIG.sections[section].levelNames;
  return (sectionNames && sectionNames[level]) || CONFIG.levelNames[level];
}

// Keep a level between the lowest (1) and the deepest (3).
function clampLevel(level) {
  return Math.min(CONFIG.deepestLevel, Math.max(CONFIG.lowestLevel, level));
}

// Fill in the level dots and name, and stop the buttons at levels 1 and 3.
function updateLevelDisplay() {
  const levelName = levelNameFor(session.section, session.level);
  elements.levelDots.forEach((dot) => {
    dot.classList.toggle('is-filled', Number(dot.dataset.level) <= session.level);
  });
  elements.levelName.textContent = levelName;
  elements.levelIndicator.setAttribute('aria-label',
    `Level ${session.level} of ${CONFIG.deepestLevel}: ${levelName}. Applies from the next card.`);
  elements.shallowerButton.disabled = session.level === CONFIG.lowestLevel;
  elements.deeperButton.disabled = session.level === CONFIG.deepestLevel;
}

// ----------------------------------------------------------
// Gated switches (18+ in Dating; Party mode, 18+ wording and We go way back
// in Friends & Teammates)
// ----------------------------------------------------------

// The open section's gated switches, left to right (empty if it has none).
function currentToggleNames() {
  return CONFIG.sections[session.section].toggles;
}

// True only when the named switch is on (and confirmed) and the open
// section is the one that switch belongs to.
function isToggleOnHere(toggleName) {
  return session.toggles[toggleName] && sectionHasToggle(session.section, toggleName);
}

// What the shuffler needs to know when dealing: the switches, and in Large
// Groups a test for the cards that fit the setup (modes, age, online).
function dealOptions() {
  const options = {
    includeAdult: isToggleOnHere('adult'),
    partyMode: isToggleOnHere('party'),
    wayBack: isToggleOnHere('wayBack'),
  };
  if (CONFIG.sections[session.section]?.setupForm) {
    options.matches = groupsCardMatcher(session.groupsSetup);
  }
  return options;
}

// True if a switch can be changed right now. A switch that requires another
// (18+ wording requires Party mode) can only be changed while that one is on.
function canChangeToggle(toggleName) {
  const requiredToggle = CONFIG.toggles[toggleName].requires;
  return requiredToggle === undefined || isToggleOnHere(requiredToggle);
}

// True if a card may be shown right now: 18+, Party and nostalgic cards need
// their switch on. (18+ wording has no cards of its own; it only changes
// Party cards' wording.)
function isCardAllowedNow(question) {
  return Object.keys(CONFIG.toggles).every((toggleName) => {
    const { cardFlag } = CONFIG.toggles[toggleName];
    const isGatedCard = cardFlag !== null && question[cardFlag] === true;
    return !isGatedCard || isToggleOnHere(toggleName);
  });
}

// A switch was flipped. Turning on needs Confirm in the dialog first; until
// then the switch stays off. Turning off never asks. Either way, the change
// applies from the next card.
async function handleToggleChange(event) {
  const input = event.target;
  const toggleName = input.dataset.toggle;
  const toggle = CONFIG.toggles[toggleName];
  if (!input.checked) {
    turnOffToggle(toggleName);
    updateToggleStates();
    if (toggle.turnOffClearsVisit) {
      restartVisitWithout(toggle.cardFlag);
    } else {
      session.cardStack.refreshUpcoming();
    }
    return;
  }
  input.checked = false;
  const confirmed = await askToConfirm(toggle.confirm);
  if (confirmed) {
    setToggle(toggleName, true);
    updateToggleStates();
    session.cardStack.refreshUpcoming();
  }
}

// Turn a switch off, along with any switch that requires it
// (turning Party mode off also turns 18+ wording off).
function turnOffToggle(toggleName) {
  setToggle(toggleName, false);
  for (const [otherName, other] of Object.entries(CONFIG.toggles)) {
    if (other.requires === toggleName && session.toggles[otherName]) {
      setToggle(otherName, false);
    }
  }
}

// Store a switch's choice for this tab only (sessionStorage), and update
// the page's theme (every switch changes it: themeWhenOn or themeModifier).
function setToggle(toggleName, isOn) {
  session.toggles[toggleName] = isOn;
  save(CONFIG.toggles[toggleName].storageKey, isOn, 'session');
  applyTheme(currentThemeName());
  debugLog('Toggle changed', { toggle: toggleName, on: isOn });
}

// The theme for the open section: its own, or the theme of the last switch
// in its list that is on and has one (Party mode 'friends-party', then
// 18+ wording 'friends-party-adult'; Dating's 18+ 'dating-adult'). A switch
// with a themeModifier that is on adds it to the end ('friends-wayback',
// 'friends-party-wayback', 'friends-party-adult-wayback').
function currentThemeName() {
  const onHere = currentToggleNames().filter(isToggleOnHere).map((toggleName) => CONFIG.toggles[toggleName]);
  const switchThemes = onHere.filter((toggle) => toggle.themeWhenOn).map((toggle) => toggle.themeWhenOn);
  const baseTheme = switchThemes.length > 0 ? switchThemes[switchThemes.length - 1] : session.section;
  const modifiers = onHere.filter((toggle) => toggle.themeModifier).map((toggle) => toggle.themeModifier);
  return [baseTheme, ...modifiers].join('-');
}

// Read every switch's choice saved earlier in this tab. A switch whose
// required switch is off stays off.
function loadToggles() {
  for (const toggleName of Object.keys(CONFIG.toggles)) {
    session.toggles[toggleName] = loadSaved(CONFIG.toggles[toggleName].storageKey, false, 'session') === true;
  }
  for (const [toggleName, toggle] of Object.entries(CONFIG.toggles)) {
    if (toggle.requires !== undefined && !session.toggles[toggle.requires]) {
      session.toggles[toggleName] = false;
    }
  }
}

// Show the open section's switches (none in Icebreaker, Large Groups or
// Barkada Nights), with labels and states.
function updateToggleDisplay() {
  const toggleNames = currentToggleNames();
  elements.toggleSetting.hidden = toggleNames.length === 0;
  elements.toggleSetting.replaceChildren(...toggleNames.map(createSwitch));
  updateToggleStates();
}

// Build one switch from the template in index.html.
function createSwitch(toggleName) {
  const switchElement = elements.switchTemplate.content.firstElementChild.cloneNode(true);
  const input = switchElement.querySelector('.switch__input');
  input.dataset.toggle = toggleName;
  input.addEventListener('change', handleToggleChange);
  switchElement.querySelector('.switch__label').textContent = CONFIG.toggles[toggleName].label;
  switchElement.querySelector('.switch__label-short').textContent = CONFIG.toggles[toggleName].shortLabel;
  return switchElement;
}

// Set each switch to on or off, and make a switch that can't be changed yet
// unavailable, with a tooltip saying which switch to turn on first.
function updateToggleStates() {
  for (const input of elements.toggleSetting.querySelectorAll('.switch__input')) {
    const toggleName = input.dataset.toggle;
    input.checked = isToggleOnHere(toggleName);
    input.disabled = !canChangeToggle(toggleName);
    const requiredToggle = CONFIG.toggles[toggleName].requires;
    input.closest('.switch').title = input.disabled ? `Turn on ${CONFIG.toggles[requiredToggle].label} first` : '';
  }
}

// Show the toolbar above the card with full words if the switches and the
// level fit on one line, or as chips (short labels, − and +) if they don't.
// If even the chips don't fit (three switches on a phone), the switches get
// a row of their own above the level. Runs when the labels change and
// whenever the toolbar changes width.
function fitCardToolbar() {
  const toolbar = elements.cardToolbar;
  const doesNotFit = () => toolbar.scrollWidth > toolbar.clientWidth;
  toolbar.classList.remove('is-compact', 'is-stacked');
  toolbar.classList.toggle('is-compact', doesNotFit());
  toolbar.classList.toggle('is-stacked', doesNotFit());
}

// Reopen the section so no card with this flag (e.g. 18+) is showing, lined
// up, or reachable with Back. Keeps the current card if it doesn't have the flag.
function restartVisitWithout(cardFlag) {
  const currentQuestion = session.history[session.currentPosition];
  const keepCardId = currentQuestion && currentQuestion[cardFlag] !== true ? currentQuestion.id : null;
  openSection(session.section, session.level, keepCardId);
}

// ----------------------------------------------------------
// Screens
// ----------------------------------------------------------

// Show the start screen and close any open card stack or page. The More
// area starts closed on every visit.
function showStartScreen() {
  closeCardStack();
  closePage();
  setMoreAreaOpen(false);
  elements.cardScreen.hidden = true;
  elements.startScreen.hidden = false;
  applyTheme('neutral');
  saveStartScreenVisit();
}

// Show one of the pages (About, Movements) instead of the start or card screen.
function showPage(pageId) {
  closeCardStack();
  elements.startScreen.hidden = true;
  elements.cardScreen.hidden = true;
  applyTheme('neutral');
  openPage(pageId);
}

// The address changed: a page link in the More area, the browser's Back or
// Forward, or an address typed in. Show the page it names; leaving a page
// goes back to the start screen, with the More area open at that page's link.
async function handleAddressChange(event) {
  const leavingPageId = pageIdFromUrl(event.oldURL);
  const nextPageId = pageIdFromUrl(event.newURL);
  if (nextPageId === null && leavingPageId === null) {
    return;
  }
  session.pageOpenedFromHome = nextPageId !== null && leavingPageId === null;
  // An open dialog (e.g. a setup form) would sit on top of the page
  document.querySelectorAll('dialog[open]').forEach((dialog) => dialog.close());
  const showNewScreen = () => {
    // Read the address again: it may have changed during the fade
    const pageId = pageIdFromUrl(window.location.href);
    if (pageId !== null) {
      showPage(pageId);
    } else {
      showStartScreenAtLink(leavingPageId);
    }
  };
  // A fade already running ignores this one, so wait and try again
  while (!(await changeScreenWithFade(showNewScreen))) {
    await wait(readCssDurationMs('--duration-theme-fade'));
  }
}

// The start screen as you left it for a page: More open, that link focused.
function showStartScreenAtLink(pageId) {
  showStartScreen();
  setMoreAreaOpen(true);
  elements.moreChoices.querySelector(`[href="#${pageId}"]`)?.focus({ preventScroll: true });
}

// A page's Back button: the homepage. If the page was opened from there, step
// back in the browser's history, so its own Back button doesn't come here
// again; if it was opened from a direct link, just drop the page's address.
function leavePage() {
  if (session.pageOpenedFromHome) {
    window.history.back();
    return;
  }
  const pageId = pageIdFromUrl(window.location.href);
  window.history.replaceState(null, '', window.location.pathname + window.location.search);
  changeScreenWithFade(() => showStartScreenAtLink(pageId));
}

// Open a section at a level. If resumeCardId names a card from this
// section, it goes back on top so you continue where you left off.
function openSection(section, level, resumeCardId) {
  closeCardStack();
  session.section = section;
  const usesLevels = sectionUsesLevels(section);
  session.level = usesLevels ? clampLevel(level) : null;
  const resumeQuestion = findResumableQuestion(resumeCardId);
  if (resumeQuestion) {
    // It may still be in its pool; take it out so it isn't dealt again this visit.
    session.shuffler.takeOut(resumeQuestion);
  }
  session.history = resumeQuestion ? [resumeQuestion] : [];
  session.currentPosition = 0;
  session.isFirstCardOfVisit = true;

  elements.startScreen.hidden = true;
  elements.cardScreen.hidden = false;
  elements.sectionTitle.textContent = CONFIG.sections[section].name;
  updateToggleDisplay();
  applyTheme(currentThemeName());
  // Large Groups: the gear reopens the setup form; no level controls
  elements.groupsSettingsButton.hidden = !CONFIG.sections[section].setupForm;
  elements.rateButton.hidden = !canRateSection(section);
  elements.modeChip.hidden = !CONFIG.sections[section].setupForm;
  elements.levelControls.hidden = !usesLevels;
  if (usesLevels) {
    updateLevelDisplay();
  }
  // Now the switches, gear and level controls are in place, fit them
  fitCardToolbar();
  session.cardStack = createCardStack({
    containerElement: elements.cardStack,
    getCardAt,
    onCardShown: handleCardShown,
    forgetCardsAfter,
  });
}

// The saved card to put back on top, if it belongs to the open section
// and is allowed right now (an 18+, Party or nostalgic card needs its switch
// on, and a Large Groups card must fit the setup).
function findResumableQuestion(cardId) {
  const question = cardId ? session.shuffler.findById(cardId) : null;
  if (question === null || question.section !== session.section) {
    return null;
  }
  const { matches } = dealOptions();
  if (matches && !matches(question)) {
    return null;
  }
  return isCardAllowedNow(question) ? question : null;
}

// Remove the current card stack, returning any unshown cards to their pools.
function closeCardStack() {
  if (session.cardStack === null) {
    return;
  }
  forgetCardsAfter(session.currentPosition);
  session.cardStack.destroy();
  session.cardStack = null;
  stopCardTimer();
}

// A section button was pressed: resume that section if it's where you
// were last, otherwise start it at level 1. A gated section (Barkada Nights)
// asks once per tab first, and a section with a setup form (Large Groups)
// shows the form first; Cancel, Home or Escape stays on the start screen.
async function chooseSection(section) {
  if (!isGateConfirmed(section)) {
    applyTheme(section);
    const confirmed = await askToConfirm(CONFIG.sections[section].gate);
    if (!confirmed) {
      applyTheme('neutral');
      return;
    }
    save(CONFIG.sections[section].gate.storageKey, true, 'session');
  }
  if (CONFIG.sections[section].setupForm) {
    applyTheme(section);
    const setup = await openGroupsSetup(session.groupsSetup);
    // Home or Escape: stay on the start screen
    if (setup === null || setup === 'home') {
      applyTheme('neutral');
      return;
    }
    session.groupsSetup = setup;
  }
  const place = loadPlace();
  if (place && place.section === section) {
    openSection(section, place.level, place.currentCardId);
  } else {
    openSection(section, CONFIG.lowestLevel, null);
  }
}

// True if a section has no gate, or its gate was confirmed in this tab.
function isGateConfirmed(section) {
  const { gate } = CONFIG.sections[section];
  return !gate || loadSaved(gate.storageKey, false, 'session') === true;
}

// Clear seen cards and the saved place, after asking first.
async function resetProgress() {
  const confirmed = await askToConfirm({
    message: 'Reset? This forgets which cards you have seen and where you were.',
    confirmLabel: 'Reset',
  });
  if (!confirmed) {
    return;
  }
  clearSaved([CONFIG.storageKeys.seenIds, CONFIG.storageKeys.place]);
  session.shuffler.reset();
  session.section = null;
  session.level = CONFIG.lowestLevel;
  session.history = [];
  debugLog('Progress reset');
  showStartScreen();
}

// ----------------------------------------------------------
// Controls
// ----------------------------------------------------------

// Add the start-screen buttons, row by row from CONFIG.startScreenRows. A row
// of two sections splits into two equal halves. Each button wears its own
// section's theme, so it previews the colours inside.
function renderSectionButtons() {
  for (const row of CONFIG.startScreenRows) {
    const buttons = row.map(createSectionButton);
    if (buttons.length === 1) {
      elements.sectionChoices.append(buttons[0]);
    } else {
      const rowElement = document.createElement('div');
      rowElement.className = 'section-row--split';
      rowElement.append(...buttons);
      elements.sectionChoices.append(rowElement);
    }
  }
}

// The More area's items: smaller section buttons, and links to the pages.
function renderMoreItems() {
  document.getElementById('more-button-label').textContent = CONFIG.moreLabels.button;
  document.getElementById('more-intro').textContent = CONFIG.moreLabels.intro;
  for (const { section, page } of CONFIG.moreItems) {
    const item = section ? createSectionButton(section) : createPageLink(page);
    item.classList.add('section-button--small');
    elements.moreChoices.append(item);
  }
}

// One link to a page. It looks like a section button in quiet paper colours;
// being a real link, it changes the address (see handleAddressChange).
function createPageLink(pageId) {
  const link = document.createElement('a');
  link.className = 'section-button section-button--page';
  link.href = `#${pageId}`;
  link.append(...createButtonText(CONFIG.pages[pageId].title, CONFIG.pages[pageId].hint));
  return link;
}

// Open or close the More area. Opening scrolls it into view (smoothly,
// unless the person prefers reduced motion).
function setMoreAreaOpen(isOpen) {
  elements.moreArea.hidden = !isOpen;
  elements.moreButton.setAttribute('aria-expanded', String(isOpen));
  if (isOpen) {
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    elements.moreArea.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'nearest' });
  }
}

// One start-screen button for a section.
function createSectionButton(sectionId) {
  const section = CONFIG.sections[sectionId];
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'section-button';
  button.dataset.theme = sectionId;

  if (section.sticker) {
    const sticker = document.createElement('span');
    sticker.className = 'section-sticker';
    sticker.textContent = section.sticker;
    button.append(sticker);
  }
  button.append(...createButtonText(section.name, section.hint));

  const openThisSection = () => chooseSection(sectionId);
  button.addEventListener('click', () => changeScreenWithFade(openThisSection));
  return button;
}

// The two lines on a section button or page link: its name and its hint.
function createButtonText(name, hint) {
  const nameElement = document.createElement('span');
  nameElement.className = 'section-button__name';
  nameElement.textContent = name;
  const hintElement = document.createElement('span');
  hintElement.className = 'section-button__hint';
  hintElement.textContent = hint;
  return [nameElement, hintElement];
}

// The gear in Large Groups: change the setup without losing your place. The
// card on top stays; the next cards follow the new setup.
async function changeGroupsSetup() {
  const setup = await openGroupsSetup(session.groupsSetup);
  if (setup === 'home') {
    changeScreenWithFade(showStartScreen);
    return;
  }
  if (setup === null) {
    return;
  }
  session.groupsSetup = setup;
  savePlace('cards');
  session.cardStack.refreshUpcoming();
  // A new group size changes the time on the chip
  updateModeChip(session.history[session.currentPosition]);
}

// Connect every button and the arrow keys. Runs once at startup.
function connectControls() {
  renderSectionButtons();
  renderMoreItems();
  elements.resetButton.addEventListener('click', resetProgress);
  elements.moreButton.addEventListener('click', () => setMoreAreaOpen(elements.moreArea.hidden));
  elements.pageBackButton.addEventListener('click', leavePage);
  window.addEventListener('hashchange', handleAddressChange);
  elements.homeButton.addEventListener('click', () => changeScreenWithFade(showStartScreen));
  elements.shallowerButton.addEventListener('click', () => changeLevel(-1));
  elements.deeperButton.addEventListener('click', () => changeLevel(1));
  elements.nextButton.addEventListener('click', () => session.cardStack.showNext('left'));
  elements.saveButton.addEventListener('click', saveCurrentCard);
  elements.bigViewButton.addEventListener('click', showBigView);
  elements.rateButton.addEventListener('click', markCardRated);
  elements.bigViewButton.setAttribute('aria-label', CONFIG.bigView.open);
  elements.bigViewButton.title = CONFIG.bigView.open;
  // A click anywhere in the big view closes it (Close and Escape do too)
  document.getElementById('big-view').addEventListener('click', (event) => event.currentTarget.close());
  elements.groupsSettingsButton.addEventListener('click', changeGroupsSetup);
  elements.groupsSettingsButton.setAttribute('aria-label', CONFIG.groups.labels.settings);
  elements.groupsSettingsButton.title = CONFIG.groups.labels.settings;
  elements.backButton.addEventListener('click', () => session.cardStack.showPrevious());
  new ResizeObserver(fitCardToolbar).observe(elements.cardToolbar);
  document.addEventListener('keydown', handleArrowKeys);
}

// Left/right arrows move through cards, but only on the card screen,
// not while a dialog is open, and not with a modifier key (Alt+Left is
// the browser's own Back).
function handleArrowKeys(event) {
  const hasModifier = event.altKey || event.ctrlKey || event.metaKey;
  // The big view is a dialog, but arrows still change the card behind it
  if (session.cardStack === null || (isDialogOpen() && !isBigViewOpen()) || hasModifier) {
    return;
  }
  if (event.key === 'ArrowRight') {
    session.cardStack.showNext('left');
  } else if (event.key === 'ArrowLeft') {
    session.cardStack.showPrevious();
  }
}

// ----------------------------------------------------------
// Save: a picture of the card on top
// ----------------------------------------------------------

let isSaving = false;

// Make a picture of the card on top, exactly as it reads now (Gentle or
// Classic wording), and save it to the device. Extra presses while saving
// are ignored. Swiping carries on as normal.
async function saveCurrentCard() {
  const question = session.history[session.currentPosition];
  if (isSaving || question === null || question === undefined) {
    return;
  }
  isSaving = true;
  try {
    // The fonts are almost always loaded already; waiting only if they aren't
    // keeps the picture from ever using a plain fallback font.
    if (!cardImageFontsReady()) {
      await loadCardImageFonts();
    }
    // Use the words on screen (see shownText)
    const content = buildCardContent(question);
    const card = {
      ...content,
      text: shownText(content),
      level: question.level,
      levelName: levelNameFor(question.section, question.level),
      credit: CONFIG.sections[question.section].imageCredit || CONFIG.cardImage.credit,
      // Large Groups: the mode and time go under the card instead of the level
      modeLabel: modeLabel(content),
    };
    const blob = canvasToPngBlob(drawCardImage(card));
    const fileEnd = question.mode ? question.mode.replaceAll('_', '-') : `L${question.level}`;
    const fileName = `${CONFIG.cardImage.fileNamePrefix}-${question.section}-${fileEnd}.png`;
    const result = await saveImage(blob, fileName);
    debugLog('Card saved', { cardId: question.id, fileName, result });
    if (result === 'downloaded') {
      showToast(CONFIG.saveLabels.saved);
    }
  } finally {
    isSaving = false;
  }
}

// Show a short message (e.g. "Card saved") for a moment.
let toastTimer = null;
function showToast(message) {
  elements.toast.textContent = message;
  elements.toast.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    elements.toast.hidden = true;
  }, CONFIG.toastMs);
}

// ----------------------------------------------------------
// Error display
// ----------------------------------------------------------

// Show a plain, specific error message in place of every screen.
function showError(message) {
  closePage();
  elements.startScreen.hidden = true;
  elements.cardScreen.hidden = true;
  elements.errorMessage.textContent = message;
  elements.errorMessage.hidden = false;
}

// ----------------------------------------------------------
// Startup
// ----------------------------------------------------------

// Load all data, set up the shuffler, then reopen where you left off.
async function startApp() {
  applyTheme('neutral');
  let data;
  try {
    data = await loadAllData();
  } catch (error) {
    showError(error.message);
    return;
  }
  const allFiles = [...CONFIG.questionFileUrls, CONFIG.sourcesUrl, CONFIG.factsUrl].join(', ');
  if (data === null) {
    showError(`Couldn't read the questions. Check that each of these files is a list: ${allFiles}.`);
    return;
  }
  const { questions, sources, facts } = data;
  if (questions.length === 0) {
    showError(`No questions found. Check ${CONFIG.questionFileUrls.join(', ')}.`);
    return;
  }
  session.sourcesById = new Map(sources.map((source) => [source.id, source]));
  session.factsById = new Map(facts.map((fact) => [fact.id, fact]));
  loadToggles();
  session.groupsSetup = loadGroupsSetup();
  session.shuffler = createShuffler(questions, loadSaved(CONFIG.storageKeys.seenIds, []));
  connectControls();
  restorePlace();
}

// Show the page the address names, if any. Otherwise reopen the section and
// level you were on, or show the start screen.
function restorePlace() {
  const pageId = pageIdFromUrl(window.location.href);
  if (pageId !== null) {
    showPage(pageId);
    return;
  }
  const place = loadPlace();
  debugLog('Restoring place', place);
  // Large Groups resumes only if this tab still has a setup with a mode
  // ticked, and a gated section (Barkada Nights) only if its gate was
  // confirmed in this tab; otherwise the start screen shows
  const needsSetup = place && CONFIG.sections[place.section].setupForm && session.groupsSetup.modes.length === 0;
  const needsGate = place && !isGateConfirmed(place.section);
  if (place && place.screen === 'cards' && !needsSetup && !needsGate) {
    openSection(place.section, place.level, place.currentCardId);
  } else {
    showStartScreen();
  }
}

startApp();
