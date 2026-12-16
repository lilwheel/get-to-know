// ==========================================================
// Large Groups
// The setup form shown when the section opens (and from the gear button):
// group size, audience age, online session and the modes to deal. Also
// says which cards fit a setup and how long a mode takes, and runs the
// Think & Pop and Pair Share timers. Every word and number comes from
// CONFIG.groups.
// ==========================================================

import { CONFIG } from './config.js';
import { debugLog } from './debug.js';
import { askToConfirm } from './dialog.js';
import { loadSaved, save } from './storage.js';

const settings = CONFIG.groups;
const dialogElement = document.getElementById('groups-setup');
const formElement = document.getElementById('groups-setup-form');
const onlineInput = document.getElementById('groups-online');
const startButton = document.getElementById('groups-start');
const noteElement = document.getElementById('groups-setup-note');
const modesDropdown = document.getElementById('groups-modes-dropdown');
const modesPickedElement = document.getElementById('groups-modes-picked');
const START_VALUE = 'start';
const HOME_VALUE = 'home';
let isFormBuilt = false;

// ----------------------------------------------------------
// Public
// ----------------------------------------------------------

// The setup saved in this tab, or the defaults. Anything that no longer
// matches CONFIG (a renamed mode, say) falls back to its default.
export function loadGroupsSetup() {
  const saved = loadSaved(settings.storageKey, null, 'session');
  const defaults = settings.defaultSetup;
  if (saved === null || typeof saved !== 'object') {
    return { ...defaults };
  }
  const setup = {
    size: Object.hasOwn(settings.sizes, saved.size) ? saved.size : defaults.size,
    age: Object.hasOwn(settings.ages, saved.age) ? saved.age : defaults.age,
    online: saved.online === true,
    modes: Array.isArray(saved.modes) ? saved.modes.filter((mode) => Object.hasOwn(settings.modes, mode)) : [],
  };
  setup.modes = setup.modes.filter((mode) => isModeAvailable(mode, setup.online));
  return setup;
}

// Show the setup form filled in with `setup`. Resolves with the new setup
// after Start (and saves it for this tab), 'home' if Home was pressed, or
// null if the form was closed with Escape.
export function openGroupsSetup(setup) {
  buildFormOnce();
  fillForm(setup);
  dialogElement.returnValue = '';
  dialogElement.showModal();
  // Start on the chosen group size, the form's first question
  formElement.querySelector('input[name="size"]:checked').focus();
  return new Promise((resolve) => {
    dialogElement.addEventListener('close', () => {
      if (dialogElement.returnValue === HOME_VALUE) {
        resolve(HOME_VALUE);
        return;
      }
      if (dialogElement.returnValue !== START_VALUE) {
        resolve(null);
        return;
      }
      const newSetup = readForm();
      save(settings.storageKey, newSetup, 'session');
      debugLog('Groups setup', newSetup);
      resolve(newSetup);
    }, { once: true });
  });
}

// A test for the shuffler: true if a card fits the setup (a ticked mode,
// tagged for the chosen age, and able to run online if the session is online).
export function groupsCardMatcher(setup) {
  return (question) => setup.modes.includes(question.mode)
    && Array.isArray(question.ages) && question.ages.includes(setup.age)
    && isModeAvailable(question.mode, setup.online);
}

// How many minutes a mode takes for a group size.
export function minutesFor(mode, size) {
  return settings.modes[mode].minutesBySize[size];
}

// What a card shows about its mode: the name, the time for the group size
// ("about 2 min"), the one-line instruction, and its timer's starting words
// (null without a timer), so a card sliding in never shows an empty timer.
export function describeMode(mode, size) {
  const { name, instruction } = settings.modes[mode];
  const timer = settings.timers[mode];
  const firstStep = timer ? timer.steps[0] : null;
  return {
    modeName: name,
    timeText: settings.labels.time(minutesFor(mode, size)),
    instruction,
    timerStart: firstStep ? { label: firstStep.label, time: formatSeconds(firstStep.seconds, firstStep.seconds) } : null,
  };
}

// ----------------------------------------------------------
// Card timers (Think & Pop's 10-second think time, Pair Share's 30 + 30)
// Only the card on top runs one; a new card on top restarts it.
// ----------------------------------------------------------

let runningTimer = null;

// Count down a mode's steps in its timer element, then show the done line.
// Uses the clock rather than counting ticks, so it never drifts.
export function startCardTimer(timerElement, mode) {
  stopCardTimer();
  const timer = settings.timers[mode];
  if (!timerElement || !timer) {
    return;
  }
  const startedAt = Date.now();
  const totalSeconds = timer.steps.reduce((sum, step) => sum + step.seconds, 0);
  const show = () => {
    let elapsed = (Date.now() - startedAt) / 1000;
    if (elapsed >= totalSeconds) {
      renderTimer(timerElement, timer.done, '', true);
      stopCardTimer();
      return;
    }
    for (const step of timer.steps) {
      if (elapsed < step.seconds) {
        renderTimer(timerElement, step.label, formatSeconds(Math.ceil(step.seconds - elapsed), step.seconds), false);
        return;
      }
      elapsed -= step.seconds;
    }
  };
  show();
  runningTimer = setInterval(show, 250);
}

// Stop the running timer, if any (a new card, or the stack closing).
export function stopCardTimer() {
  clearInterval(runningTimer);
  runningTimer = null;
}

// Write the timer's words only when they change (it's checked four times a
// second, and the big view copies every change).
function renderTimer(timerElement, label, time, isDone) {
  setTextIfChanged(timerElement.querySelector('.card__timer-label'), label);
  setTextIfChanged(timerElement.querySelector('.card__timer-time'), time);
  if (timerElement.classList.contains('is-done') !== isDone) {
    timerElement.classList.toggle('is-done', isDone);
  }
}

// Change an element's text only if it's different, so nothing redraws needlessly.
function setTextIfChanged(element, text) {
  if (element.textContent !== text) {
    element.textContent = text;
  }
}

// A short count shows plain seconds ("7"); a half-minute one shows the
// clock ("0:07"), so the format never changes mid-count.
function formatSeconds(seconds, stepSeconds) {
  return stepSeconds >= 30 ? `0:${String(seconds).padStart(2, '0')}` : String(seconds);
}

// ----------------------------------------------------------
// Building the form (once, from CONFIG.groups)
// ----------------------------------------------------------

// Fill in the form's labels and choices the first time it opens.
function buildFormOnce() {
  if (isFormBuilt) {
    return;
  }
  isFormBuilt = true;
  const { labels } = settings;
  document.getElementById('groups-setup-heading').textContent = labels.heading;
  document.getElementById('groups-size-legend').textContent = labels.size;
  document.getElementById('groups-age-legend').textContent = labels.age;
  document.getElementById('groups-modes-legend').textContent = labels.modes;
  document.getElementById('groups-modes-label').textContent = `${labels.modes}:`;
  document.getElementById('groups-setup-home').addEventListener('click', () => dialogElement.close(HOME_VALUE));
  document.getElementById('groups-online-label').textContent = labels.online;
  startButton.textContent = labels.start;

  document.getElementById('groups-size-choices').append(...Object.entries(settings.sizes)
    .map(([value, size]) => createChip('radio', 'size', value, size.label, size.detail)));
  document.getElementById('groups-age-choices').append(...Object.entries(settings.ages)
    .map(([value, label]) => createChip('radio', 'age', value, label, '')));
  document.getElementById('groups-mode-choices').append(...Object.keys(settings.modes).map(createModeOption));

  formElement.addEventListener('change', updateFormState);
}

// One chip: a real radio or checkbox inside a label, with optional small text.
function createChip(type, name, value, label, detail) {
  const chip = document.createElement('label');
  chip.className = 'choice-chip';
  const input = document.createElement('input');
  input.type = type;
  input.name = name;
  input.value = value;
  chip.append(input);
  if (type === 'checkbox') {
    const box = document.createElement('span');
    box.className = 'choice-chip__box';
    box.setAttribute('aria-hidden', 'true');
    chip.append(box);
  }
  const text = document.createElement('span');
  text.className = 'choice-chip__text';
  const labelElement = document.createElement('span');
  labelElement.textContent = label;
  const detailElement = document.createElement('span');
  detailElement.className = 'choice-chip__detail';
  detailElement.textContent = detail;
  detailElement.hidden = detail === '';
  text.append(labelElement, detailElement);
  chip.append(text);
  return chip;
}

// One mode row: its tick box chip and a "?" button that opens its help.
function createModeOption(mode) {
  const option = document.createElement('div');
  option.className = 'mode-option';
  const chip = createChip('checkbox', 'mode', mode, settings.modes[mode].name, '');
  const helpButton = document.createElement('button');
  helpButton.type = 'button';
  helpButton.className = 'control-button help-button';
  helpButton.textContent = '?';
  helpButton.setAttribute('aria-label', `${settings.labels.helpButton} ${settings.modes[mode].name}`);
  helpButton.addEventListener('click', () => showModeHelp(mode));
  option.append(chip, helpButton);
  return option;
}

// The "?" pop-up: what the mode is, how long it takes with the chosen group
// size, and how to run it online when the session is online.
function showModeHelp(mode) {
  const { name, help, online } = settings.modes[mode];
  const size = readForm().size;
  const lines = [help, settings.labels.about(minutesFor(mode, size), settings.sizes[size].label)];
  if (onlineInput.checked) {
    lines.push(online === null ? settings.labels.notOnline : online);
  }
  askToConfirm({ heading: name, message: lines.join('\n'), confirmLabel: settings.labels.close, showCancel: false });
}

// ----------------------------------------------------------
// Filling, reading and updating the form
// ----------------------------------------------------------

// Set every field of the form to a setup.
function fillForm(setup) {
  setRadio('size', setup.size);
  setRadio('age', setup.age);
  onlineInput.checked = setup.online;
  for (const input of modeInputs()) {
    input.checked = setup.modes.includes(input.value);
  }
  // Open the Modes dropdown when nothing is ticked yet, so the choices show
  modesDropdown.open = setup.modes.length === 0;
  updateFormState();
}

// Tick the radio chip with this value in a group (size or age).
function setRadio(name, value) {
  for (const input of formElement.querySelectorAll(`input[name="${name}"]`)) {
    input.checked = input.value === value;
  }
}

// The setup the form shows now.
function readForm() {
  const checkedValue = (name) => formElement.querySelector(`input[name="${name}"]:checked`)?.value;
  return {
    size: checkedValue('size') ?? settings.defaultSetup.size,
    age: checkedValue('age') ?? settings.defaultSetup.age,
    online: onlineInput.checked,
    modes: modeInputs().filter((input) => input.checked).map((input) => input.value),
  };
}

// Online greys out the modes that need a room (unticking them), and Start
// only works with at least one mode ticked.
function updateFormState() {
  const online = onlineInput.checked;
  for (const input of modeInputs()) {
    const available = isModeAvailable(input.value, online);
    input.disabled = !available;
    if (!available) {
      input.checked = false;
    }
    const detail = input.closest('.choice-chip').querySelector('.choice-chip__detail');
    detail.textContent = available ? '' : settings.labels.notOnline;
    detail.hidden = available;
  }
  const picked = modeInputs().filter((input) => input.checked).map((input) => settings.modes[input.value].name);
  modesPickedElement.textContent = picked.length > 0 ? picked.join(', ') : settings.labels.nonePicked;
  startButton.disabled = picked.length === 0;
  noteElement.textContent = picked.length > 0 ? '' : settings.labels.pickMode;
}

// The modes' tick boxes.
function modeInputs() {
  return [...formElement.querySelectorAll('input[name="mode"]')];
}

// Speed Sharing and This or That need people in one room, so they can't run online.
function isModeAvailable(mode, online) {
  return !online || settings.modes[mode].online !== null;
}
