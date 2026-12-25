// ==========================================================
// Pages (About the cards, Support these Meaningful Movements)
// Reading pages opened from the homepage's More area. Each has its own
// address (its id in CONFIG.pages, e.g. "#about"), so it can be linked
// directly and the browser's Back button works. One page element in
// index.html is filled in with whichever page is open. js/app.js decides
// when to show it.
// ==========================================================

import { CONFIG } from './config.js';
import { debugLog } from './debug.js';

const screenElement = document.getElementById('page-screen');
const titleElement = document.getElementById('page-title');
const bodyElement = document.getElementById('page-body');

// The browser tab's title on the homepage, put back when a page closes.
const homeDocumentTitle = document.title;

// The page an address points to ("…/#about" gives "about"), or null for
// the homepage and for any address that isn't a page.
export function pageIdFromUrl(url) {
  const id = new URL(url).hash.slice(1);
  return Object.hasOwn(CONFIG.pages, id) ? id : null;
}

// Fill in a page and show it from the top. The heading takes the focus, so
// keyboards and screen readers start there.
export function openPage(pageId) {
  const { title, emptyText } = CONFIG.pages[pageId];
  titleElement.textContent = title;
  const emptyElement = document.createElement('p');
  emptyElement.className = 'page-panel';
  emptyElement.textContent = emptyText;
  bodyElement.replaceChildren(emptyElement);

  document.title = `${title} · ${homeDocumentTitle}`;
  screenElement.hidden = false;
  screenElement.parentElement.scrollTop = 0;
  titleElement.focus({ preventScroll: true });
  debugLog('Page opened', { page: pageId });
}

// Hide the page screen.
export function closePage() {
  screenElement.hidden = true;
  document.title = homeDocumentTitle;
}
