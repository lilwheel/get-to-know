// ==========================================================
// Page parts
// The small building blocks the reading pages share: headings, text
// and inked panels (css/styles.css "Page screen").
// ==========================================================

// A heading, level 2 for a part of the page or 3 for a panel's title.
export function createHeading(level, text) {
  const heading = document.createElement(`h${level}`);
  heading.className = level === 2 ? 'page-heading' : 'page-panel__title';
  heading.textContent = text;
  return heading;
}

// A paragraph.
export function createText(text, className = 'page-text') {
  const paragraph = document.createElement('p');
  paragraph.className = className;
  paragraph.textContent = text;
  return paragraph;
}

// An inked panel around some elements.
export function createPanel(...children) {
  const panel = document.createElement('section');
  panel.className = 'page-panel';
  panel.append(...children);
  return panel;
}
