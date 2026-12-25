// ==========================================================
// About the cards
// Builds the page's content from the data, so it can't drift out of
// date: the frameworks (data/frameworks.json), the sources the cards
// cite (data/sources.json), card counts from the loaded bank, and the
// sections, levels, modes and switches from CONFIG.
// ==========================================================

import { CONFIG } from './config.js';
import { createHeading, createPanel, createText } from './page-parts.js';

// Everything on the page, in order. bank is {questions, sources}.
export function buildAboutPage(frameworks, bank) {
  const { originsHeading, originsIntro, featuresHeading, closingNote } = CONFIG.pages.about;
  return [
    createHeading(2, originsHeading),
    createText(originsIntro),
    ...frameworks.map((framework) => createFrameworkPanel(framework, bank)),
    createHeading(2, featuresHeading),
    ...createFeaturePanels(),
    createPanel(...closingNote.map((line) => createText(line))),
  ];
}

// ----------------------------------------------------------
// Where the questions come from
// ----------------------------------------------------------

// One framework: its name, which sections use it and roughly how many cards,
// the explanation, and the sources its cards cite.
function createFrameworkPanel(framework, { questions, sources }) {
  const cards = questions.filter((question) => question.framework === framework.id);
  const usedSourceIds = new Set(cards.map((card) => card.source_id));
  const usedSources = sources.filter((source) => usedSourceIds.has(source.id));

  const list = document.createElement('ul');
  list.className = 'page-links';
  list.append(...usedSources.map(createSourceItem));
  return createPanel(
    createHeading(3, framework.name),
    createText(`${sectionNamesOf(cards)} · ${roughCount(cards.length)}`, 'page-panel__meta'),
    createText(framework.explanation),
    list,
  );
}

// The sections some cards belong to, by name, in homepage order:
// "Icebreaker and Dating".
function sectionNamesOf(cards) {
  const used = new Set(cards.map((card) => card.section));
  return allSectionIds()
    .filter((sectionId) => used.has(sectionId))
    .map((sectionId) => CONFIG.sections[sectionId].name)
    .join(' and ');
}

// "about 370 cards": to the nearest ten, so the page stays calm to read.
function roughCount(count) {
  return `about ${(Math.round(count / 10) * 10).toLocaleString('en-GB')} cards`;
}

// One source: its title as a link (opening in a new tab) and who published
// it. An original source has no page, so it's plain text.
function createSourceItem(source) {
  const item = document.createElement('li');
  if (!source.url) {
    item.textContent = source.title;
    return item;
  }
  const link = document.createElement('a');
  link.className = 'page-link';
  link.href = source.url;
  link.target = '_blank';
  link.rel = 'noopener noreferrer';
  link.textContent = `${source.title} (${source.name})`;
  item.append(link);
  return item;
}

// ----------------------------------------------------------
// How the app works
// ----------------------------------------------------------

// One panel each for the sections, levels, Large Groups modes, switches and buttons.
function createFeaturePanels() {
  const { sections, levelNames, levelAbout, groups, toggles, pages } = CONFIG;
  const { featureHeadings, levelsNote, switchesNote, onlineAbout, buttons } = pages.about;
  const ownLevelNames = Object.values(sections)
    .filter((section) => section.levelNames)
    .map((section) => `${section.name} calls the levels ${joinWords(Object.values(section.levelNames))}.`);
  // Only switches a section really shows, each with its section's name
  const switches = allSectionIds().flatMap((sectionId) => sections[sectionId].toggles
    .map((name) => [`${toggles[name].label} (${sections[sectionId].name})`, toggles[name].about]));

  return [
    createDefinitionPanel(featureHeadings.sections, allSectionIds()
      .map((sectionId) => [sections[sectionId].name, sections[sectionId].about])),
    createDefinitionPanel(featureHeadings.levels, Object.keys(levelNames)
      .map((level) => [levelNames[level], levelAbout[level]]), [levelsNote, ...ownLevelNames].join(' ')),
    createDefinitionPanel(featureHeadings.modes, Object.values(groups.modes)
      .map((mode) => [mode.name, mode.help])),
    createDefinitionPanel(featureHeadings.switches,
      [...switches, [`${groups.labels.online} (${sections.groups.name})`, onlineAbout]], switchesNote),
    createDefinitionPanel(featureHeadings.buttons, buttons),
  ];
}

// A panel of terms and what they mean, with an optional note under them.
function createDefinitionPanel(heading, definitions, note = '') {
  const list = document.createElement('dl');
  list.className = 'page-definitions';
  for (const [term, meaning] of definitions) {
    const termElement = document.createElement('dt');
    termElement.textContent = term;
    const meaningElement = document.createElement('dd');
    meaningElement.textContent = meaning;
    list.append(termElement, meaningElement);
  }
  return createPanel(createHeading(3, heading), list, ...(note ? [createText(note)] : []));
}

// ----------------------------------------------------------
// Shared helpers
// ----------------------------------------------------------

// Every section id a player can open, in the order the homepage lists them.
function allSectionIds() {
  const inMoreArea = CONFIG.moreItems.filter((item) => item.section).map((item) => item.section);
  return [...CONFIG.startScreenRows.flat(), ...inMoreArea];
}

// "Kanal, Kanalers and Kanalest"
function joinWords(words) {
  return `${words.slice(0, -1).join(', ')} and ${words.at(-1)}`;
}
