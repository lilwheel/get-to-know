// ==========================================================
// Card stack
// Shows the current card on top with up to two cards behind it
// (never more than three cards in the page). Moves forward by flying
// the top card off-screen, and back by sliding the previous card in.
// The app tells the stack which card belongs at each position.
// ==========================================================

import { CONFIG } from './config.js';
import { debugLog } from './debug.js';
import { attachSwipe } from './swipe.js';
import { readCssDurationMs } from './timing.js';

// A depth one past the last visible card: the card is there but transparent,
// so it can fade into the back of the stack.
const HIDDEN_DEPTH = CONFIG.maxCardsInPage;

// ----------------------------------------------------------
// Public: create the stack
// ----------------------------------------------------------

// Build a card stack inside containerElement.
// getCardAt(position) returns what that card shows: {id, type, text, factText,
// factCitation, factUrl, sourceName, sourceUrl, canPass, dareWho, isParty, isAdult,
// isOriginal, rateUrl, isRated},
// plus on Large Groups cards {modeName, timeText, instruction, timerStart}.
// onCardShown(position) runs whenever a new card settles on top.
// forgetCardsAfter(position) runs just before the upcoming cards are rebuilt,
// so the app can drop the cards it had lined up after that position.
// onCardRated(cardId) runs when a card's Rate link is opened.
export function createCardStack({ containerElement, getCardAt, onCardShown, forgetCardsAfter, onCardRated }) {
  const stack = {
    containerElement,
    getCardAt,
    onCardShown,
    forgetCardsAfter,
    onCardRated,
    currentPosition: 0,
    isAnimating: false,
    needsUpcomingRefresh: false,
    isDestroyed: false,
    cardElements: [], // index 0 is the top card
  };

  renderInitialCards(stack);
  onCardShown(stack.currentPosition);

  return {
    showNext: (direction = 'left') => showNext(stack, direction),
    showPrevious: () => showPrevious(stack),
    refreshUpcoming: () => refreshUpcoming(stack),
    destroy: () => destroy(stack),
  };
}

// ----------------------------------------------------------
// Building cards
// ----------------------------------------------------------

// Create the elements for the top card and the cards behind it.
function renderInitialCards(stack) {
  for (let depth = 0; depth < CONFIG.maxCardsInPage; depth += 1) {
    const cardElement = createCardElement(stack, stack.getCardAt(stack.currentPosition + depth));
    setDepth(cardElement, depth);
    stack.containerElement.prepend(cardElement);
    stack.cardElements.push(cardElement);
  }
}

// Build one card: the text in the middle (with the dare label and "who"
// line on dares), an optional Pass button, and the footnote at the bottom.
function createCardElement(stack, card) {
  const cardElement = document.createElement('article');
  cardElement.className = 'card';
  cardElement.classList.toggle('card--adult', card.isAdult);
  cardElement.dataset.cardId = card.id;

  if (card.isParty) {
    cardElement.append(createBadge(CONFIG.cardLabels.party, 'card__badge--party'));
  }
  if (card.isAdult) {
    cardElement.append(createBadge(CONFIG.cardLabels.adult));
  }
  cardElement.append(createBodyElement(card));
  if (card.canPass) {
    cardElement.append(createPassButton(stack, card));
  }
  if (card.timerStart) {
    cardElement.append(createTimerElement(card.timerStart));
  }
  // Nothing to say, link to or rate (the "no questions" card): no footnote
  if (card.factText || card.sourceUrl || card.rateUrl) {
    cardElement.append(createFootnoteElement(stack, card));
  }
  attachSwipe(cardElement, {
    canSwipe: () => cardElement.dataset.depth === '0' && !stack.isAnimating,
    onSwipe: (direction) => showNext(stack, direction),
  });
  return cardElement;
}

// Build the middle of the card. A dare gets a small "Dare" label above the
// text and its section's "who" line ("Whole table") under it, if it has one;
// a question is just its text (plus the instruction on Large Groups cards).
function createBodyElement(card) {
  const bodyElement = document.createElement('div');
  bodyElement.className = 'card__body';

  const textElement = document.createElement('p');
  textElement.className = 'card__question';
  textElement.classList.toggle('card__question--long', card.text.length > CONFIG.longCardTextCharacters);
  textElement.textContent = card.text;

  if (card.type !== 'dare') {
    bodyElement.append(textElement);
    // Large Groups: how to run the card's mode, under the question
    if (card.instruction) {
      const instructionElement = document.createElement('p');
      instructionElement.className = 'card__instruction';
      instructionElement.textContent = card.instruction;
      bodyElement.append(instructionElement);
    }
    return bodyElement;
  }
  const labelElement = document.createElement('p');
  labelElement.className = 'card__label';
  labelElement.textContent = CONFIG.cardLabels.dare;
  bodyElement.append(labelElement, textElement);
  if (card.dareWho) {
    const whoElement = document.createElement('p');
    whoElement.className = 'card__who';
    whoElement.textContent = card.dareWho;
    bodyElement.append(whoElement);
  }
  return bodyElement;
}

// Large Groups: the timer row (Think & Pop, Pair Share), in the Pass button's
// place, showing its starting words. js/groups.js runs it on the card on top;
// it never blocks anything.
function createTimerElement({ label, time }) {
  const timerElement = document.createElement('div');
  timerElement.className = 'card__timer';
  timerElement.setAttribute('role', 'timer');
  const labelElement = document.createElement('span');
  labelElement.className = 'card__timer-label';
  labelElement.textContent = label;
  const timeElement = document.createElement('span');
  timeElement.className = 'card__timer-time';
  timeElement.textContent = time;
  timerElement.append(labelElement, timeElement);
  return timerElement;
}

// Build a small badge for the card's corner: "Party" (a starburst) on
// Party mode cards, "18+" (the plain sticker) on adult cards. An optional
// modifier class changes its shape.
function createBadge(text, modifierClass = '') {
  const badgeElement = document.createElement('span');
  badgeElement.className = `card__badge ${modifierClass}`.trim();
  badgeElement.textContent = text;
  return badgeElement;
}

// Build the Pass button: skips this card with no penalty, exactly like Next.
function createPassButton(stack, card) {
  const passButton = document.createElement('button');
  passButton.type = 'button';
  passButton.className = 'toggle-button card__pass';
  passButton.textContent = CONFIG.cardLabels.pass;
  passButton.addEventListener('click', () => {
    debugLog('Card passed', { cardId: card.id });
    showNext(stack, 'left');
  });
  return passButton;
}

// Build the footnote: "Did you know?" and a research finding, then a row of
// links (opening in a new tab): the study behind the finding, where the card
// idea came from, and Rate on the right. Any part is left out when the card
// has none. Most cards have no finding, so their footnote is one short row.
// Original cards have no source to link, so that row says "Original card".
function createFootnoteElement(stack, card) {
  const { factIntro, study, cardSource, original } = CONFIG.cardLabels;
  const footnoteElement = document.createElement('footer');
  footnoteElement.className = 'card__footnote';
  if (!card.factText) {
    footnoteElement.classList.add('card__footnote--source-only');
  }

  if (card.factText) {
    const factElement = document.createElement('p');
    factElement.className = 'card__fact';
    const introElement = document.createElement('strong');
    introElement.className = 'card__fact-intro';
    introElement.textContent = factIntro;
    factElement.append(introElement, ` ${card.factText}`);
    footnoteElement.append(factElement);
  }

  const links = [];
  if (card.factUrl) {
    links.push(createFootnoteLink(card.factUrl, `${study}: ${card.factCitation}`));
  }
  if (card.sourceUrl) {
    links.push(createFootnoteLink(card.sourceUrl, `${cardSource}: ${card.sourceName}`));
  }
  const rowElement = document.createElement('div');
  rowElement.className = 'card__footnote-row';
  const linksElement = document.createElement('p');
  linksElement.className = 'card__links';
  linksElement.append(...links);
  if (card.isOriginal) {
    linksElement.append(original);
  }
  rowElement.append(linksElement);
  if (card.rateUrl) {
    rowElement.append(createRateLink(stack, card));
  }
  footnoteElement.append(rowElement);
  return footnoteElement;
}

// Build the Rate link: opens the feedback form for this card in a new tab,
// and from then on shows a tick.
function createRateLink(stack, card) {
  const rateLink = createFootnoteLink(card.rateUrl, '');
  rateLink.className = 'card__rate';
  showRated(rateLink, card.isRated);
  rateLink.addEventListener('click', () => {
    stack.onCardRated(card.id);
    showRated(rateLink, true);
  });
  return rateLink;
}

// Set a Rate link's words, on screen and for screen readers.
function showRated(rateLink, isRated) {
  const { label, ratedLabel, spokenLabel, spokenRatedLabel } = CONFIG.feedback;
  rateLink.textContent = isRated ? ratedLabel : label;
  rateLink.setAttribute('aria-label', isRated ? spokenRatedLabel : spokenLabel);
}

// Build one footnote link that opens in a new tab.
function createFootnoteLink(url, text) {
  const linkElement = document.createElement('a');
  linkElement.className = 'card__source';
  linkElement.href = url;
  linkElement.target = '_blank';
  linkElement.rel = 'noopener noreferrer';
  linkElement.textContent = text;
  return linkElement;
}

// Place a card at a depth in the stack. Only the top card can be used;
// the ones behind are inert so they can't be focused, clicked or read aloud.
function setDepth(cardElement, depth) {
  cardElement.dataset.depth = String(depth);
  cardElement.inert = depth > 0;
}

// ----------------------------------------------------------
// Moving forward
// ----------------------------------------------------------

// Fly the top card off to one side and bring the next card to the top.
async function showNext(stack, direction) {
  if (stack.isAnimating) {
    return;
  }
  stack.isAnimating = true;

  const leavingCard = stack.cardElements.shift();
  flyOff(leavingCard, direction);
  // The next card springs up to the top through its depth transition
  // (css/styles.css --easing-spring), which already overshoots a little.
  stack.cardElements.forEach((cardElement, depth) => setDepth(cardElement, depth));

  await waitForTransition(leavingCard, readCssDurationMs('--duration-fly'));
  if (stack.isDestroyed) {
    return;
  }
  leavingCard.remove();
  stack.currentPosition += 1;
  addCardAtBack(stack);

  finishMove(stack);
}

// Start the fly-off animation from wherever the card currently is.
function flyOff(cardElement, direction) {
  cardElement.classList.remove('is-dragging');
  cardElement.style.transform = '';
  cardElement.classList.add(direction === 'right' ? 'card--off-right' : 'card--off-left');
}

// Add a new card at the back of the stack and fade it in.
function addCardAtBack(stack) {
  const backDepth = CONFIG.maxCardsInPage - 1;
  const card = stack.getCardAt(stack.currentPosition + backDepth);
  const cardElement = createCardElement(stack, card);
  setDepth(cardElement, HIDDEN_DEPTH);
  stack.containerElement.prepend(cardElement);
  forceStyleUpdate(cardElement);
  setDepth(cardElement, backDepth);
  stack.cardElements.push(cardElement);
}

// ----------------------------------------------------------
// Moving back
// ----------------------------------------------------------

// Slide the previous card back in from the left, on top of the stack.
async function showPrevious(stack) {
  if (stack.isAnimating || stack.currentPosition === 0) {
    return;
  }
  stack.isAnimating = true;

  // Remove the back card first so the page never holds more than three.
  stack.cardElements.pop().remove();
  stack.cardElements.forEach((cardElement, depth) => setDepth(cardElement, depth + 1));

  const returningCard = createCardElement(stack, stack.getCardAt(stack.currentPosition - 1));
  returningCard.classList.add('card--off-left', 'card--no-transition');
  setDepth(returningCard, 0);
  stack.containerElement.append(returningCard);
  forceStyleUpdate(returningCard);
  returningCard.classList.remove('card--off-left', 'card--no-transition');
  stack.cardElements.unshift(returningCard);

  await waitForTransition(returningCard, readCssDurationMs('--duration-settle'));
  if (stack.isDestroyed) {
    return;
  }
  stack.currentPosition -= 1;
  finishMove(stack);
}

// ----------------------------------------------------------
// Replacing upcoming cards and closing the stack
// ----------------------------------------------------------

// Rebuild the cards behind the top one (e.g. after a level change), so the
// next card comes from the new level. Waits if a move is still animating.
function refreshUpcoming(stack) {
  if (stack.isAnimating) {
    stack.needsUpcomingRefresh = true;
    return;
  }
  stack.forgetCardsAfter(stack.currentPosition);
  for (let depth = 1; depth < stack.cardElements.length; depth += 1) {
    const oldCardElement = stack.cardElements[depth];
    const newCardElement = createCardElement(stack, stack.getCardAt(stack.currentPosition + depth));
    setDepth(newCardElement, depth);
    oldCardElement.replaceWith(newCardElement);
    stack.cardElements[depth] = newCardElement;
  }
}

// Remove every card and stop any animation that is still finishing.
function destroy(stack) {
  stack.isDestroyed = true;
  stack.cardElements = [];
  stack.containerElement.replaceChildren();
}

// ----------------------------------------------------------
// Shared helpers
// ----------------------------------------------------------

// Unlock input, apply any refresh that had to wait, and tell the app
// which card is now on top.
function finishMove(stack) {
  stack.isAnimating = false;
  if (stack.needsUpcomingRefresh) {
    stack.needsUpcomingRefresh = false;
    refreshUpcoming(stack);
  }
  debugLog('Card stack moved', {
    position: stack.currentPosition,
    cardsInPage: stack.containerElement.children.length,
  });
  stack.onCardShown(stack.currentPosition);
}

// Make the browser apply a card's starting style now, so the next
// style change animates instead of jumping straight to the end.
function forceStyleUpdate(element) {
  element.getBoundingClientRect();
}

// Resolve when the element's transform animation ends, or after its
// duration plus a safety margin if the browser never reports the end.
function waitForTransition(element, durationMs) {
  return new Promise((resolve) => {
    const timeoutId = setTimeout(finish, durationMs + CONFIG.transitionSafetyMarginMs);
    // Stop listening and waiting, then let the caller carry on. Runs only once.
    function finish() {
      clearTimeout(timeoutId);
      element.removeEventListener('transitionend', handleTransitionEnd);
      resolve();
    }
    // Finish when this card's own transform transition ends (not a child's, not opacity).
    function handleTransitionEnd(event) {
      if (event.target === element && event.propertyName === 'transform') {
        finish();
      }
    }
    element.addEventListener('transitionend', handleTransitionEnd);
  });
}
