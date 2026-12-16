// ==========================================================
// Big view
// The magnifier button shows the card on top full-screen, with the question
// as large as the screen allows (so a room can read it from a projector).
// Arrow keys still move through the cards while it's open. Large Groups
// cards also show their mode, instruction and a copy of the running timer.
// ==========================================================

import { CONFIG } from './config.js';

const dialogElement = document.getElementById('big-view');
const modeElement = document.getElementById('big-view-mode');
const questionElement = document.getElementById('big-view-question');
const instructionElement = document.getElementById('big-view-instruction');
const timerElement = document.getElementById('big-view-timer');
const textArea = document.getElementById('big-view-text');

let timerObserver = null;
dialogElement.querySelector('.big-view__close').textContent = CONFIG.bigView.close;

// ----------------------------------------------------------
// Public
// ----------------------------------------------------------

// Open the big view for a card: { text, modeLine, instruction } plus the card
// element on screen (to copy its timer, if it has one).
export function openBigView(card, cardElement) {
  showCard(card, cardElement);
  if (!dialogElement.open) {
    dialogElement.showModal();
    window.addEventListener('resize', fitQuestion);
    dialogElement.addEventListener('close', stopWatching, { once: true });
  }
  fitQuestion();
}

// Swap in the new top card while the big view is open (after Back or Next).
export function updateBigView(card, cardElement) {
  if (dialogElement.open) {
    showCard(card, cardElement);
    fitQuestion();
  }
}

// True while the big view is on screen.
export function isBigViewOpen() {
  return dialogElement.open;
}

// ----------------------------------------------------------
// Filling in and sizing
// ----------------------------------------------------------

// Fill in the question, and the mode, instruction and timer where there are any.
function showCard({ text, modeLine, instruction }, cardElement) {
  modeElement.textContent = modeLine || '';
  modeElement.hidden = !modeLine;
  questionElement.textContent = text;
  instructionElement.textContent = instruction || '';
  instructionElement.hidden = !instruction;
  mirrorTimer(cardElement ? cardElement.querySelector('.card__timer') : null);
}

// The largest font size (in whole pixels) at which the question fits its
// area without scrolling or breaking a word, found by halving the range.
function fitQuestion() {
  const { minFontPx, maxFontRatio } = CONFIG.bigView;
  let low = minFontPx;
  let high = Math.max(minFontPx, Math.floor(Math.min(window.innerWidth, window.innerHeight * 1.6) * maxFontRatio));
  while (low < high) {
    const middle = Math.ceil((low + high) / 2);
    questionElement.style.fontSize = `${middle}px`;
    const fits = textArea.scrollHeight <= textArea.clientHeight && questionElement.scrollWidth <= questionElement.clientWidth;
    if (fits) {
      low = middle;
    } else {
      high = middle - 1;
    }
  }
  questionElement.style.fontSize = `${low}px`;
}

// Large Groups: keep the big view's timer in step with the card's timer.
function mirrorTimer(cardTimer) {
  stopObservingTimer();
  timerElement.hidden = cardTimer === null;
  if (cardTimer === null) {
    return;
  }
  const copy = () => {
    const label = cardTimer.querySelector('.card__timer-label').textContent;
    const time = cardTimer.querySelector('.card__timer-time').textContent;
    timerElement.textContent = time ? `${label} ${time}` : label;
    timerElement.classList.toggle('is-done', cardTimer.classList.contains('is-done'));
  };
  copy();
  timerObserver = new MutationObserver(copy);
  timerObserver.observe(cardTimer, { subtree: true, childList: true, characterData: true, attributes: true });
}

// Stop copying the card's timer.
function stopObservingTimer() {
  if (timerObserver) {
    timerObserver.disconnect();
    timerObserver = null;
  }
}

// The big view closed: stop following the timer and the window size.
function stopWatching() {
  stopObservingTimer();
  window.removeEventListener('resize', fitQuestion);
}
