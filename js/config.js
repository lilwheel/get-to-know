// ==========================================================
// App settings
// The one CONFIG object (plus a small helper that reads it). Every
// tunable number and section setting in the JavaScript lives here.
// Animation durations and easings live in CSS variables (css/styles.css)
// so prefers-reduced-motion can change them in one place.
// ==========================================================

// True if a section shows the named toggle ('adult', 'party', 'adultWording'
// or 'wayBack').
// Used by the shuffler and the app, so a toggle can never affect another section.
export function sectionHasToggle(section, toggleName) {
  const sectionSettings = CONFIG.sections[section];
  return sectionSettings !== undefined && sectionSettings.toggles.includes(toggleName);
}

export const CONFIG = {
  // Data files, loaded once at startup. Every card file in the list is merged
  // into one bank, so cards could be split across files later if needed.
  questionFileUrls: ['data/questions.json'],
  sourcesUrl: 'data/sources.json',
  // The research findings shown in each card's footnote ("Did you know?").
  factsUrl: 'data/facts.json',

  // The sections, in the order their buttons appear on the start screen.
  // The key is the section id used in the data and as the theme name.
  //   name:           shown on the start button and the card screen header
  //   hint:           the line under the name on the start button
  //   about:          one sentence on who it's for, on the About the cards page
  //   hasPassButton:  show a Pass button on every card (no penalty for using it)
  //   toggles:        the gated switches this section shows, left to right, from
  //                   `toggles` below (empty for none). A toggle only ever works in
  //                   its own section.
  //   usesLevels:     (optional, default true) false = no levels and no Go Deeper or
  //                   Go Shallower (Large Groups uses modes instead)
  //   setupForm:      (optional) true = choosing the section opens its setup form
  //                   first (Large Groups; see `groups` below and js/groups.js)
  //   emptyText:      (optional) what the "no cards" card says in this section
  //   levelNames:     (optional) this section's own names for levels 1-3
  //   gate:           (optional) a once-per-session "are you sure?" before the
  //                   section opens: heading, message, confirm label, storage key
  //   imageCredit:    (optional) the credit at the bottom of this section's Save
  //                   pictures, instead of cardImage.credit
  //   sticker:        (optional) a small sticker on the section's button ("Beta")
  //   dareWho:        (optional) the line under a dare instead of cardLabels.dareWho
  //                   ("Whole table"); '' shows none (a dare may be for one person)
  // To add a section: add it here and to startScreenRows (or moreItems)
  // below, add its cards, and give it a theme in css/styles.css (README,
  // "Add a section").
  sections: {
    // Warm-ups for a whole room: classes, lectures, youth groups and training.
    // Always clean (ages 12 and up): no switches of any kind.
    groups: {
      name: 'Large Groups',
      hint: 'Warm-up Exercise for the Room',
      about: 'Warm-ups for a whole room, such as a class, a workshop or a youth group, from age 12. You choose the group size, ages and modes first.',
      hasPassButton: false,
      toggles: [],
      usesLevels: false,
      setupForm: true,
      emptyText: 'No cards for this setup yet. Try another age or more modes.',
    },
    // Beta: Filipino barkada humour (Taglish, kanal jokes, swardspeak, Gen Z
    // slang), adults only. Plays like Friends & Teammates, without switches.
    barkada: {
      name: 'Barkada Nights',
      hint: 'Kanal humour for your barkada (18+)',
      about: 'Filipino barkada humour in Taglish, for adults only. Still in beta, so expect changes.',
      sticker: 'Beta',
      hasPassButton: true,
      toggles: [],
      levelNames: { 1: 'Kanal', 2: 'Kanalers', 3: 'Kanalest' },
      gate: {
        heading: 'Barkada Nights (Beta)',
        message: 'Kanal humour, Taglish and green jokes for your barkada. Everyone here is 18+ and game? Skip anything, anytime.',
        confirmLabel: 'Confirm',
        storageKey: 'getting-to-know.barkada-gate',
      },
      imageCredit: 'Getting to Know — Barkada Nights (Beta)',
      dareWho: '',
    },
    icebreaker: {
      name: 'Icebreaker',
      hint: 'New Connections and First Dates',
      about: 'For people who have just met, including on a first date.',
      hasPassButton: false,
      toggles: [],
    },
    friends: {
      name: 'Friends & Teammates',
      hint: 'Questions for the Whole Table',
      about: 'For a table of friends or colleagues, with questions everyone answers and dares you do together.',
      hasPassButton: true,
      toggles: ['party', 'adultWording', 'wayBack'],
    },
    dating: {
      name: 'Dating',
      hint: 'Getting Deeper and Dreaming Together',
      about: 'For couples who want to know each other better, from daily life to big dreams.',
      hasPassButton: false,
      toggles: ['adult'],
    },
  },

  // Gated switches: off by default, and turning one on needs Confirm in a dialog.
  // The choice lives in sessionStorage, so it resets when the tab closes.
  //   label:              the text beside the switch
  //   shortLabel:         the switch's text on narrow cards, where it shrinks to a chip
  //   about:              what it does, on the About the cards page
  //   cardFlag:           the card field that marks this toggle's cards ("adult",
  //                       "party" or "nostalgic"), or null for a switch that only
  //                       changes wording
  //   storageKey:         where the choice is kept (sessionStorage)
  //   confirm:            what the dialog shows: an optional heading, the message
  //                       (each line on its own line), and the button text
  //   turnOffClearsVisit: true = turning it off reopens the section, so none of its
  //                       cards stay on screen or behind Back; false = normal cards
  //                       just resume from the next swipe
  //   themeWhenOn:        (optional) a theme the page switches to while it's on. With
  //                       several switches on, the last one in the section's list wins.
  //   themeModifier:      (optional) added to whatever theme is showing while it's on,
  //                       e.g. 'wayback' turns 'friends-party' into 'friends-party-wayback'
  //   oneInEveryByLevel:  (optional, switches with cards that mix in) how often its
  //                       cards come up at each level; see js/shuffler.js
  //   requires:           (optional) another switch that must be on before this one
  //                       can be changed; turning that one off turns this one off too
  toggles: {
    adult: {
      label: 'Include 18+ questions',
      shortLabel: '18+',
      about: "Mixes in questions about desire, needs and boundaries at the Personal and Deep levels. You both confirm you're 18 or older.",
      cardFlag: 'adult',
      storageKey: 'getting-to-know.include-adult',
      confirm: {
        message: 'Both of you confirm you are 18 or older.',
        confirmLabel: 'Confirm',
      },
      turnOffClearsVisit: true,
      // While 18+ is on, the page uses this deeper theme (css/styles.css).
      themeWhenOn: 'dating-adult',
      // How often 18+ cards come up while the switch is on: at level 2, one in
      // every 5 cards; at level 3, one in every 3. Levels not listed get none.
      // Cards are dealt in blocks of that size with exactly one 18+ card in a
      // random spot, so the rate is steady rather than streaky.
      oneInEveryByLevel: { 2: 5, 3: 3 },
    },
    party: {
      label: 'Party mode',
      shortLabel: 'Party',
      about: 'Swaps in bolder questions and dares, some with a sip. Everyone must be of legal drinking age, any sip can be non-alcoholic, and anyone can pass.',
      cardFlag: 'party',
      storageKey: 'getting-to-know.party-mode',
      confirm: {
        heading: 'Party mode',
        message: [
          'Everyone playing is of legal drinking age.',
          "Any sip can be non-alcoholic. Let's not force anyone to drink alcohol.",
          "No need to force anyone to answer questions/dares they're not comfortable with.",
          'Look after each other.',
        ].join('\n'),
        confirmLabel: 'Confirm',
      },
      turnOffClearsVisit: false,
      // While Party mode is on, the page uses this bolder theme (css/styles.css).
      themeWhenOn: 'friends-party',
    },
    // Classic wording for Party cards: "drink" instead of "take a sip", without
    // "harmless" or "or passes" (the card's text_classic in data/questions.json).
    // The rules don't change, so its confirm screen repeats them.
    adultWording: {
      label: 'Include 18+ wording',
      shortLabel: '18+',
      about: 'Changes the wording on Party cards, such as “drink” instead of “take a sip”. It needs Party mode to be on.',
      cardFlag: null,
      storageKey: 'getting-to-know.adult-wording',
      confirm: {
        heading: '18+ wording',
        message: [
          'Everyone playing confirms they are 18 or older.',
          "Any drink can be non-alcoholic. Let's not force anyone to drink alcohol.",
          "No need to force anyone to answer questions/dares they're not comfortable with.",
          'Look after each other.',
        ].join('\n'),
        confirmLabel: 'Confirm',
      },
      turnOffClearsVisit: false,
      requires: 'party',
      themeWhenOn: 'friends-party-adult',
    },
    // For groups who've known each other a long time: about half the cards
    // become nostalgic ones (data/questions.json "nostalgic": true). Works with
    // Party mode: the other half are then Party cards, in the chosen wording.
    wayBack: {
      label: 'We go way back',
      shortLabel: 'BFF',
      about: 'For friends with history: about half the cards become old memories and catch-ups.',
      cardFlag: 'nostalgic',
      storageKey: 'getting-to-know.way-back',
      confirm: {
        heading: 'We go way back',
        message: "For friends with history. Expect old memories, catch-ups and a few deep cuts. Skip anything you'd rather not answer.",
        confirmLabel: 'Confirm',
      },
      turnOffClearsVisit: false,
      // While it's on, every Friends theme turns to its sepia "old photo" shade
      // (friends-wayback, friends-party-wayback, friends-party-adult-wayback).
      themeModifier: 'wayback',
      // One nostalgic card in every 2 at each level, in a random spot per block
      // of 2. When a level's nostalgic cards run out, normal cards carry on.
      oneInEveryByLevel: { 1: 2, 2: 2, 3: 2 },
    },
  },

  // The start screen's rows of section buttons, top to bottom. A row with two
  // sections splits into two equal halves side by side.
  startScreenRows: [['icebreaker', 'groups'], ['friends'], ['dating']],

  // The More area under the homepage buttons, top to bottom. Each item is
  // either a section (an id in `sections`; promoting one to the homepage means
  // moving its id from here into startScreenRows) or a page (an id in `pages`).
  moreItems: [{ section: 'barkada' }, { page: 'about' }, { page: 'support' }],
  moreLabels: {
    button: 'More',
    intro: 'New sections, where the cards come from, and causes we love.',
  },

  // The reading pages (js/pages.js). The key is also the page's address:
  // "#about". title: its heading; hint: the line under its name in the More
  // area; dataUrl: its data file; emptyText: (optional) what it says while
  // its data file is empty.
  pages: {
    about: {
      title: 'About the cards',
      hint: 'Where the questions come from',
      dataUrl: 'data/frameworks.json',
      // js/about.js builds the page from the data and from the names in this
      // file. These are the words that come from nowhere else.
      originsHeading: 'Where the questions come from',
      originsIntro: 'Each card starts from an idea about how people get to know each other. Some cards also show a “Did you know?” finding, with a link to the study.',
      featuresHeading: 'How the app works',
      featureHeadings: {
        sections: 'Sections',
        levels: 'Levels',
        modes: 'Large Groups modes',
        switches: 'Switches',
        buttons: 'Buttons and links',
      },
      levelsNote: 'Go Deeper and Go Shallower change the level from the next card.',
      switchesNote: 'Every switch starts off, and turns off again when you close the tab.',
      onlineAbout: 'For video calls: leaves out the modes where people need to stand up and move.',
      buttons: [
        ['Pass', 'Skips a card with no penalty and no questions asked. It is on every card in Friends & Teammates and Barkada Nights; anywhere else, just tap Next.'],
        ['Show bigger', 'Fills the screen with the question, so the whole table or room can read it.'],
        ['Save', 'Saves the card as a picture you can share.'],
        ['Rate', 'Opens a short form in a new tab, where you can tell us to keep, tweak or drop that card.'],
      ],
      closingNote: [
        'Cards are written by the Getting to Know team, inspired by the sources above.',
        'Loved a card, or think it needs work? Tap ★ Rate on the card to tell us.',
      ],
    },
    support: {
      title: 'Support these Meaningful Movements',
      hint: "Causes we love and think you'll love too",
      dataUrl: 'data/movements.json',
      // The note above the organisations, and each one's button
      intro: "Causes we love and think you'll love too. We're not affiliated with them, and we don't earn anything from these links.",
      visitLabel: 'Visit',
      visitHint: 'opens in a new tab',
      emptyText: "We're picking the first movements to feature. Check back soon.",
    },
  },

  // Card feedback: the Rate link in every card's footnote opens a Google Form
  // in a new tab with the card id filled in. Nothing is sent from the app
  // itself; the only thing kept is the list of card ids you have tapped Rate
  // on (for the tick). Leave formUrl empty to hide the link everywhere.
  feedback: {
    formUrl: 'https://docs.google.com/forms/d/e/1FAIpQLScNUXy4ZL4jMYvNw1PrG4KQPPyp-_D4UfekTnCWi1VeeT4foA/viewform?usp=pp_url&entry.720184681=CARD_ID_HERE',
    cardIdPlaceholder: 'CARD_ID_HERE',
    // What the link shows before and after you tap it
    label: '★ Rate',
    ratedLabel: '✓ Rated',
    // What screen readers hear instead
    spokenLabel: 'Rate this card (opens a Google Form in a new tab)',
    spokenRatedLabel: 'Rated. Rate this card again (opens a Google Form in a new tab)',
    storageKey: 'getting-to-know.rated-ids',
  },

  // Large Groups: the setup form, the four modes and their timings.
  groups: {
    // Remembered for this tab only (sessionStorage), like the switches.
    storageKey: 'getting-to-know.groups-setup',
    // What the form starts with the first time. No mode is ticked by default.
    defaultSetup: { size: 'medium', age: '12-15', online: false, modes: [] },
    sizes: {
      small: { label: 'Small', detail: 'under 15' },
      medium: { label: 'Medium', detail: '15–30' },
      large: { label: 'Large', detail: 'over 30' },
    },
    // The age bands cards are tagged with ("ages" in the data).
    ages: {
      '12-15': '12–15',
      '16-18': '16–18',
      adults: 'Adults',
    },
    // Each mode: its name, the one-line instruction on its cards, the help
    // text behind its "?" button, an extra line for online sessions (or
    // null when it can't run online), and its time in minutes per group
    // size. Large adds a minute to Speed Sharing and This or That for walking about.
    modes: {
      think_pop: {
        name: 'Think & Pop',
        instruction: 'Think quietly for 10 seconds, then call out answers. Take 3 to 5.',
        help: 'The card shows a question, then a 10-second "think first" countdown so everyone thinks quietly. Then anyone can call out an answer, popcorn style. Take 3 to 5 answers, not everyone.',
        online: 'Online: people type answers in the chat, or unmute one at a time.',
        minutesBySize: { small: 1, medium: 2, large: 2 },
      },
      pair_share: {
        name: 'Pair Share',
        instruction: 'Turn to a partner: 30 seconds each, then swap.',
        help: 'Everyone turns to a partner. Each person gets the same time to talk (30 seconds each), so no one takes over.',
        online: 'Online: use breakout rooms of two.',
        minutesBySize: { small: 2, medium: 2, large: 2 },
      },
      speed_sharing: {
        name: 'Speed Sharing',
        instruction: 'Stand up and find a new partner to chat with. Swap partners twice more.',
        help: 'Everyone stands and finds a new partner for a quick chat, then swaps partners for two more rounds.',
        online: null,
        minutesBySize: { small: 4, medium: 5, large: 6 },
      },
      this_or_that: {
        name: 'This or That',
        instruction: 'Walk to the side of the room that matches your answer. 2 or 3 people say why.',
        help: 'The card gives a choice (e.g. "Beach or mountains?") and people walk to the side of the room that matches. Then 2 or 3 people say why.',
        online: null,
        minutesBySize: { small: 2, medium: 2, large: 3 },
      },
    },
    // The timers on Think & Pop and Pair Share cards. They start by themselves
    // when the card comes to the top, never hide the question and have no
    // buttons (some facilitators read the cards while planning, not live).
    // Each step shows its label and counts down; then `done` shows.
    timers: {
      think_pop: {
        steps: [{ label: 'Think quietly…', seconds: 10 }],
        done: 'Call out your answers!',
      },
      pair_share: {
        steps: [{ label: 'First speaker', seconds: 30 }, { label: 'Swap! Second speaker', seconds: 30 }],
        done: "Time's up. Thank your partner!",
      },
    },
    labels: {
      heading: 'Set up Large Groups',
      size: 'Group size',
      age: 'Audience age',
      online: 'Online session',
      modes: 'Modes',
      start: 'Start',
      pickMode: 'Pick at least one mode',
      nonePicked: 'None picked yet',
      notOnline: 'Not available online',
      helpButton: 'About',
      settings: 'Change setup',
      about: (minutes, sizeLabel) => `About ${minutes} min with a ${sizeLabel.toLowerCase()} group.`,
      // The time on each card's mode chip, e.g. "about 2 min"
      time: (minutes) => `about ${minutes} min`,
      close: 'Close',
    },
  },

  // Card text longer than this many characters is set a little smaller
  // (css/styles.css .card__question--long), so it fits with the footnote.
  longCardTextCharacters: 110,

  // Words shown on cards.
  cardLabels: {
    dare: 'Dare',
    // Every dare is done by the whole table (decided for Phase 2). A section
    // can set its own line, or none, with sections[id].dareWho.
    dareWho: 'Whole table',
    pass: 'Pass',
    // The small badges on Party mode cards and 18+ cards.
    party: 'Party',
    adult: '18+',
    // The footnote: the research finding, then its study and where the card came from.
    factIntro: 'Did you know?',
    study: 'Study',
    cardSource: 'Card idea',
    // Beside the Rate link on cards with no source to link (Barkada Nights)
    original: 'Original card',
  },

  // Save: the picture of the card (js/card-image.js) and how it's saved (js/save.js).
  cardImage: {
    // Portrait, in pixels. Sharp on any phone screen.
    width: 1080,
    height: 1350,
    // Image pixels per on-screen CSS pixel, for outlines, shadows and stickers,
    // so they look as bold in the picture as on the card.
    scale: 2,
    // The small credit at the bottom of the picture, in ink.
    credit: 'Getting to Know',
    // File name: getting-to-know-icebreaker-L2.png (Large Groups: the mode
    // instead of the level, e.g. getting-to-know-groups-pair-share.png)
    fileNamePrefix: 'getting-to-know',
    // The card text starts at this size and shrinks a step at a time until
    // everything fits on the card, so nothing is ever cut off.
    questionFontMaxPx: 64,
    questionFontMinPx: 32,
    questionFontStepPx: 2,
  },
  // Big view (js/big-view.js): the question starts as large as this share of
  // the screen and shrinks until it fits; never smaller than minFontPx.
  bigView: {
    maxFontRatio: 0.12,
    minFontPx: 24,
    open: 'Show bigger',
    close: 'Close',
  },
  saveLabels: {
    saved: 'Card saved',
    pressAndHold: 'Press and hold the image to save it',
  },
  // How long "Card saved" stays on screen.
  toastMs: 2000,

  levelNames: {
    1: 'Light',
    2: 'Personal',
    3: 'Deep',
  },
  // What each level is like, on the About the cards page.
  levelAbout: {
    1: 'Easy, quick to answer and good for warming up.',
    2: 'Stories, habits and what you really think.',
    3: 'Values, hopes and things you may not say often.',
  },
  lowestLevel: 1,
  deepestLevel: 3,

  // Storage keys for saved progress (localStorage). The other keys sit with
  // what they store above: each toggle, the Barkada Nights gate, feedback
  // (Rate ticks) and groups (the Large Groups setup).
  storageKeys: {
    seenIds: 'getting-to-know.seen-ids',
    place: 'getting-to-know.place',
  },

  // Most cards in the page at once: the top card and two behind it.
  // css/styles.css styles one data-depth per card, so change both together.
  maxCardsInPage: 3,

  // Swiping: a drag past this share of the screen width counts as a swipe.
  swipeDistanceRatio: 0.3,
  // A release faster than this (pixels per millisecond) counts as a flick.
  flickVelocityPxPerMs: 0.5,
  // How far back in time (ms) to look when measuring release speed.
  velocitySampleWindowMs: 100,
  // How much the card tilts while dragged, in degrees per pixel moved.
  dragRotationDegreesPerPixel: 0.05,

  // Extra wait (ms) after an animation's duration in case transitionend never fires.
  transitionSafetyMarginMs: 50,

  // Feedback when a card changes.
  vibrationMs: 12,
};
