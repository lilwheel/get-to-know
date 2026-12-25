// ==========================================================
// Pages (About the cards, Support these Meaningful Movements)
// Reading pages opened from the homepage's More area. Each has its own
// address (its id in CONFIG.pages, e.g. "#about"), so it can be linked
// directly and the browser's Back button works. One page element in
// index.html is filled in with whichever page is open; its data file
// loads the first time it opens. js/app.js decides when to show it.
// ==========================================================

import { buildAboutPage } from './about.js';
import { CONFIG } from './config.js';
import { debugLog } from './debug.js';
import { loadJsonFile } from './load-json.js';
import { buildMovementsPage } from './movements.js';
import { createPanel, createText } from './page-parts.js';

const screenElement = document.getElementById('page-screen');
const titleElement = document.getElementById('page-title');
const bodyElement = document.getElementById('page-body');

// The browser tab's title on the homepage, put back when a page closes.
const homeDocumentTitle = document.title;

// What turns each page's data file into its content. A builder that returns
// nothing (no movements listed yet) leaves the page showing its emptyText.
const PAGE_BUILDERS = { about: buildAboutPage, support: buildMovementsPage };

// The page that is open, or null. Checked after loading, in case it closed.
let openPageId = null;

// The page an address points to ("…/#about" gives "about"), or null for
// the homepage and for any address that isn't a page.
export function pageIdFromUrl(url) {
  const id = new URL(url).hash.slice(1);
  return Object.hasOwn(CONFIG.pages, id) ? id : null;
}

// Show a page from the top, then fill it in. The heading takes the focus, so
// keyboards and screen readers start there. bank is {questions, sources}.
export async function openPage(pageId, bank) {
  const { title } = CONFIG.pages[pageId];
  openPageId = pageId;
  titleElement.textContent = title;
  bodyElement.replaceChildren();
  document.title = `${title} · ${homeDocumentTitle}`;
  screenElement.hidden = false;
  screenElement.parentElement.scrollTop = 0;
  titleElement.focus({ preventScroll: true });
  debugLog('Page opened', { page: pageId });

  const content = await buildContent(pageId, bank);
  if (openPageId === pageId) {
    bodyElement.replaceChildren(...content);
  }
}

// A page's content, or a panel saying why there is none.
async function buildContent(pageId, bank) {
  const { dataUrl, emptyText } = CONFIG.pages[pageId];
  try {
    const content = PAGE_BUILDERS[pageId](await loadJsonFile(dataUrl), bank);
    return content.length > 0 ? content : [createPanel(createText(emptyText))];
  } catch (error) {
    return [createPanel(createText(error.message))];
  }
}

// Hide the page screen.
export function closePage() {
  openPageId = null;
  screenElement.hidden = true;
  document.title = homeDocumentTitle;
}
