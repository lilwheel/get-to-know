// ==========================================================
// Support these Meaningful Movements
// Builds the page's content from data/movements.json: one panel per
// organisation, grouped by category. Links are used exactly as written
// in the data, with nothing added to them.
// ==========================================================

import { CONFIG } from './config.js';
import { createHeading, createPanel, createText } from './page-parts.js';

// Everything on the page, in order. Categories appear in the order the file
// first mentions them. An empty list gives no content, so the page shows its
// emptyText instead (js/pages.js).
export function buildMovementsPage(movements) {
  if (movements.length === 0) {
    return [];
  }
  const categories = [...new Set(movements.map((movement) => movement.category))];
  return [
    createText(CONFIG.pages.support.intro),
    ...categories.flatMap((category) => [
      createHeading(2, category),
      ...movements.filter((movement) => movement.category === category).map(createMovementPanel),
    ]),
  ];
}

// One organisation: its name, a line about it and a Visit button.
function createMovementPanel({ name, description, url }) {
  const { visitLabel, visitHint } = CONFIG.pages.support;
  const visitLink = document.createElement('a');
  visitLink.className = 'toggle-button page-button';
  visitLink.href = url;
  visitLink.target = '_blank';
  visitLink.rel = 'noopener noreferrer';
  visitLink.textContent = visitLabel;
  visitLink.setAttribute('aria-label', `${visitLabel} ${name} (${visitHint})`);
  return createPanel(createHeading(3, name), createText(description), visitLink);
}
