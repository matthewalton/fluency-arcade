import type { Label } from "../features/wordbook/itemLabel.ts";
import type { MinigameId } from "../game/minigames/shared/ids.ts";
import type { Reason } from "../game/types.ts";

/**
 * The English interface text: the default interface language, and the shape
 * every other language's messages are checked against (each declared
 * `satisfies InterfaceText` in its own file, `src/i18n/<code>.ts`), so a
 * missing or extra key fails the type check. Messages use ICU syntax
 * ({name} arguments). Read through next-intl (`useTranslations`,
 * `getTranslations`), never directly; `request.ts` loads only the current
 * interface language's set.
 */

export const en = {
  modes: {
    "word-strike": "Word Strike",
    "gap-guard": "Gap Guard",
    "multiple-choice": "Multiple choice",
    "sentence-building": "Sentence building",
    "matching-pairs": "Matching pairs",
    "typing-race": "Typing race",
    listening: "Listening",
  } satisfies Record<MinigameId, string>,
  modesLabel: "Minigame",
  /** Gauntlet: a random minigame every round until the hearts run out. */
  gauntlet: {
    name: "Gauntlet",
    description:
      "Round after round of random games, harder as you go. See how far you get.",
    modeLabel: "Mode",
    modes: { normal: "NORMAL", ultra: "ULTRA" },
    heartsAria: "{n} hearts",
    heartAria: "1 heart",
    /** The card's picture: the games around a big question mark. */
    previewAria: "A random game every round",
    steps: [
      "Every round is a different game, picked at random",
      "Wrong or too slow breaks a heart. Hearts don't come back",
      "Rounds get harder after {easy} and after {normal}",
    ],
    rules: [
      "NORMAL gives you {normal} hearts; ULTRA gives you {ultra}, so one miss ends the run.",
      "Your score is the rounds you survive. A Matching pairs board is one round.",
    ],
    /** The band across the board as a round starts, over the game's name. */
    roundStart: "ROUND {n}",
    round: "ROUND",
    roundAria: "Round {n}",
    /** The difficulty ladder under the HUD. */
    ladderAria: "Difficulty: {name}",
    survived: "{n} ROUNDS",
    survivedOne: "1 ROUND",
    startAgain: "START AGAIN",
    /** Stik's game over tip, naming the game missed most this run. */
    tipBroke:
      "broke {n} of your {max} hearts. A few rounds of it on its own would help.",
    tipEnded: "ended your run. A few rounds of it on its own would help.",
  },
  /** The direction switch's name; on means target → base. */
  directionSwitch: "Reverse direction",
  /** Days as the Wordbook and the versus record name them (`dayText` in `packages/core/src/lib/dayText.ts`). */
  days: {
    today: "TODAY",
    yesterday: "YESTERDAY",
    /** Two days or more ago. */
    ago: "{n} DAYS AGO",
  },
  difficulty: {
    label: "Difficulty",
    names: { easy: "EASY", normal: "NORMAL", hard: "HARD" },
  },
  /** The practice duel: only the account's missed items, no best score. */
  practice: {
    button: "PRACTISE MISSED WORDS",
    chooserTitle: "PRACTISE",
    chooserBody:
      "A duel of only the words you last missed, from every difficulty. It keeps no best score.",
    waysLabel: "Which words to practise",
    /** A locked way's hint: under {n} missed, practice can't start. */
    tooFew: "Practice needs {n}",
    wayAria: "{way}: {n} missed",
    /** A locked way, read out with why: {n} missed, under the {need} practice needs. */
    wayOffAria: "{way}: {n} missed, practice needs {need}",
    directionWay: "{from} to {to}",
    tag: "PRACTICE",
  },
  start: "START",
  /** Sentence building: submits the built sentence; the answer row and tile row name the two places a word can be. */
  sentence: {
    check: "CHECK",
    answerRow: "Your sentence",
    tileRow: "Words to place",
  },
  pressEnter: "OR PRESS ENTER",
  countdownGo: "GO!",
  go: "GO",
  you: "YOU",
  best: "BEST {score}",
  score: "Score",
  /** Word Strike's input placeholder: the language the answer is typed in. */
  hintTypeIn: "Type it in {language}",
  /** Word Strike's how-to card: the key that sends the answer, beside it. */
  enterKey: "ENTER",
  /** Listening's duel: the word is spoken, never written, until the round is over. */
  listening: {
    replay: "REPLAY",
    replayAria: "Replay the word",
    meaningsLabel: "Meanings",
  },
  /** Typing race: the text typed against the clock, and its run's result. */
  race: {
    texts: { words: "WORDS", sentences: "SENTENCES" },
    textLabel: "Text to type",
    inputLabel: "Type the text",
    timeLeftAria: "Time left {n, plural, one {# second} other {# seconds}}",
    wpm: "WPM",
    wpmAria: "{n, plural, one {# word} other {# words}} per minute",
    accuracy: "{n}%",
    accuracyAria: "Accuracy {n} percent",
    best: "BEST {n} WPM",
    timesUp: "TIME'S UP",
    result: "{wpm} WPM · {accuracy}%",
    words: "{n} WORDS",
    oneWord: "1 WORD",
    previewAria: "Words typed against the clock",
    spaceKey: "SPACE",
    /** Versus: each seat's words right in the HUD, and how far through the text each has typed. */
    wordsRightAria: "{name}: {n, plural, one {# word} other {# words}} right",
    lanesAria: "Words finished: you {you}, {rival} {theirs}",
    /** Versus game over. */
    draw: "DRAW",
    score: "{mine}–{theirs} WORDS",
    player: "Player",
    wordsRight: "WORDS",
    accuracyHeading: "ACCURACY",
    noMisses: "No mistyped words",
  },
  matchBoardLabel: "Tiles to pair",
  inputLabel: "Your answer",
  /** Under the answer input: the answer was typed with none of its language's letters, so it wasn't sent. */
  switchKeyboard: "Switch to your {language} keyboard",
  /** The one-time tip before the first game typed in a language with a keyboard of its own. */
  keyboardTip: {
    title: "{language} keyboard",
    lead: "Answers here are typed in {language}. Add its keyboard once:",
    iphone: "iPhone / iPad",
    iphoneSteps:
      "Settings > General > Keyboard > Keyboards > Add New Keyboard > {keyboard}",
    android: "Android",
    androidSteps: "Gboard > Settings > Languages > Add keyboard > {keyboard}",
    switchKeys: "Switch with the globe key.",
    close: "Close",
    done: "GOT IT",
  },
  correct: "CORRECT",
  wrong: "THE ANSWER WAS",
  tooSlow: "TOO SLOW · IT WAS",
  stageUp: "STAGE {stage}",
  comeback: "COMEBACK",
  gameOver: "GAME OVER",
  finalScore: "SCORE {score}",
  newBest: "NEW BEST!",
  toReview: "TO REVIEW",
  youAnswered: "You answered",
  tooSlowShort: "TOO SLOW",
  /** Matching pairs: the band when a board's fuse runs out. */
  timeUp: "TIME UP",
  pointsLabel: "+{points}",
  heartsAria: "{who}: {n} of {max} hearts",
  stageProgressAria:
    "Stage {stage}: {n} of {max} right answers to the next stage",
  timeLeftAria: "Time left",
  menuAria: "Back to the menu",
  /** The language step, the hub, the area screens and the top bar they share. */
  nav: {
    languageHeading: "WHAT ARE YOU LEARNING?",
    languagesLabel: "Language",
    continue: "CONTINUE",
    /** The `/language` page's title. */
    languagePageTitle: "Choose a language",
    /** The hub's logo link; starts with the visible name (WCAG 2.5.3). */
    logoAria: "{game}: choose another language",
    /** The top bar's back button, after a "<"; on a phone the "<" alone. */
    back: "BACK",
    backAria: "Back",
    /** The hub's cards, one per area. */
    areasLabel: "Areas",
    single: "SINGLE PLAYER",
    /** The Single player area's page title. */
    singleTitle: "Single player",
    singleLine: "Play solo",
    versus: "VERSUS",
    /** The hub's card for the Multiplayer page: Versus and Arena. */
    multiplayer: "MULTIPLAYER",
    multiplayerLine: "Versus · Arena",
    /** The mobile app hub's MULTIPLAYER line, while its Multiplayer page has only Versus. */
    multiplayerAppLine: "Play a friend",
    arena: "ARENA",
    /** The MULTIPLAYER and DAILY cards' line for a guest, whose card is locked. */
    guestLine: "Sign in to play",
    study: "STUDY",
    studyLine: "Wordbook",
    /** The mobile app hub's WORDBOOK card's line. */
    wordbookLine: "Focus and progress",
    leaderboard: "LEADERBOARD",
    /** A page's skeleton, for screen readers while the page loads. */
    loading: "LOADING…",
  },
  /** The Multiplayer page (`/multiplayer`): a door to Versus and one to Arena. */
  multiplayer: {
    /** The page title. */
    title: "Multiplayer",
    modesLabel: "Multiplayer modes",
    versusLine: "Race a friend in the same language.",
    versusAction: "ROOMS",
    arenaLine: "Rated 1v1 against a player of any language.",
    arenaAction: "FIND OPPONENT",
    /** Under the account's Arena rating for the current pack. */
    rating: "RATING",
  },
  /** The Single player doors page (`/single-player`, #595): a door to Wordbies and one to the minigames. */
  singlePlayer: {
    modesLabel: "Single player modes",
    wordbiesLine: "Knock out the word monsters before they reach Stik.",
    wordbiesAction: "PLAY",
    minigames: "MINIGAMES",
    minigamesLine: "Word Strike, Gap Guard and the rest, one at a time.",
    minigamesAction: "CHOOSE",
    /** Under the account's best Wordbies score in the current pack. */
    best: "BEST",
    /** The word on the tag of the Wordbie walking in the WORDBIES door's scene. */
    sceneWord: "grave",
  },
  /** Wordbies (#595): word monsters walk at Stik; type their words' translations to knock them out. */
  wordbies: {
    /** The page title. */
    title: "Wordbies",
    name: "WORDBIES",
    backAria: "Back to Single player",
    wave: "WAVE {n}",
    /** The band as a wave sets off: how many it sends. */
    waveLine: "{n} WORDBIES · FASTER",
    waveBarAria: "{n} of {max} Wordbies in this wave knocked out",
    /** Beside the input while a wrong answer locks it. */
    locked: "LOCKED",
    /** The button beside the input that sends the answer, as Enter does; its name for screen readers. */
    enterKey: "ENTER ↵",
    enterAria: "Send answer",
    result: "SCORE {score} · WAVE {wave}",
    gotThrough: "GOT THROUGH · {n}",
    /** Game over's folded list of the words the player knocked out this run. */
    knockedOut: "KNOCKED OUT · {n}",
    /** The scene, for screen readers: the words walking at Stik, closest first. */
    sceneAria: "Wordbies walking at Stik",
  },
  /** Arena (#418): the rated 1v1 mode where players of any language meet. */
  arena: {
    /** The page title. */
    title: "Arena",
    finding: "FINDING A RIVAL",
    you: "YOU",
    rival: "RIVAL",
    anyLanguage: "Any language",
    /** The rating range FIND OPPONENT searches now. */
    range: "{low}-{high}",
    findingBody:
      "You each play your own language. The rating range widens as you wait.",
    cancel: "CANCEL",
    findFailed: "Couldn't look for a rival. Try again.",
    tryAgain: "TRY AGAIN",
    /** The rival strip's label for screen readers. */
    rivalLabel: "Rival: {name}, {pack}",
    youWin: "YOU WIN!",
    youLose: "YOU LOSE",
    vs: "VS",
    heartsLeft: "{n, plural, one {# HEART LEFT} other {# HEARTS LEFT}}",
    rivalWins: "{rival} WINS",
    rivalLeft: "RIVAL LEFT",
    youLeft: "YOU LEFT",
    ratingLabel: "ARENA RATING",
    hitHardest: "HIT HARDEST",
    noneMissed: "Not one heart lost to a word.",
    tooSlow: "TOO SLOW",
    wrong: "WRONG",
    rematch: "REMATCH",
    rematchNote: "A rematch starts when you both press it.",
    rematchWaiting: "Waiting for {rival}…",
    rivalWantsRematch: "{rival} WANTS A REMATCH",
    findAnother: "FIND ANOTHER",
    /** BACK mid-match, for screen readers: leaving loses the match. */
    leaveAria: "Back: leave the match (you lose it)",
    /** A player whose account has no name. */
    nameless: "PLAYER",
    missing: "MATCH NOT FOUND",
    lostLine:
      "This match isn't yours, or it never started. Find a rival from the Multiplayer page.",
    /** Charge and attacks (#515). The HUD's label by your charge meter. */
    charge: "CHARGE",
    /** A charge meter, for screen readers. */
    chargeAria: "{who}: charge {n} of {max}",
    yourCharge: "Your charge",
    rivalCharge: "{rival}'s charge",
    attacks: { rush: "RUSH", spike: "SPIKE" },
    /** The incoming queue bar, for screen readers: `queueItem`s joined, or empty. */
    queueAria: "Incoming queue: {list}",
    queueEmpty: "Incoming queue: empty",
    queueItem: "{attack} in {n, plural, one {# second} other {# seconds}}",
    queueBlocked: "{attack} blocked",
    /** An attack's seconds left before it lands, under its icon on the queue bar. */
    queueSeconds: "{n}s",
    /** The band when your charge sends an attack. */
    sent: "{attack} SENT",
    sentLine: {
      rush: "{rival} gets less time",
      spike: "{rival} gets a harder word",
    },
    /** The band after a right answer that cancelled an incoming attack. */
    blocked: "CORRECT · {attack} BLOCKED",
    /** The band over a challenge an attack landed on: the attacks' names, then what they did. */
    landed: {
      rush: "Less time",
      spike: "A harder word",
      both: "A harder word, less time",
    },
  },
  /** The Gauntlet leaderboards (`/leaderboard`): best runs per language and mode, this week and all time. */
  leaderboard: {
    /** The page title of `/leaderboard`. */
    title: "Leaderboard",
    periods: { week: "THIS WEEK", all: "ALL TIME" },
    periodLabel: "Period",
    /** Under THIS WEEK: the time to the Monday 00:00 UTC reset, from `days`, `hours` or `minutes`. */
    resetsIn: "RESETS IN {time}",
    days: "{d}D {h}H",
    hours: "{h}H",
    minutes: "{m}M",
    /** The countdown as screen readers hear it, from `daysAria`, `hoursAria` or `minutesAria`. */
    resetsInAria: "Resets in {time}",
    daysAria:
      "{d, plural, one {# day} other {# days}} {h, plural, one {# hour} other {# hours}}",
    hoursAria: "{h, plural, one {# hour} other {# hours}}",
    minutesAria: "{m, plural, one {# minute} other {# minutes}}",
    rounds: "ROUNDS",
    /** A ranked row as screen readers hear it. */
    rowAria:
      "Rank {rank}: {name}, {rounds, plural, one {# round} other {# rounds}}",
    /** A board with no runs yet. */
    empty: "No runs yet. Be the first!",
    play: "PLAY GAUNTLET",
    start: "START GAUNTLET",
    /** The pinned row: the viewer's own place, or a sign-in prompt for a guest. */
    yourRow: "Your best run",
    you: "YOU",
    /** The pinned row's rank with no run on the board. */
    noRank: "–",
    signIn: "SIGN IN",
  },
  /** The daily challenge: its hub card, its duel and its game over. */
  daily: {
    /** The hub card's name, the duel's name and its tag in the HUD. */
    tag: "DAILY",
    /** The page title of `/daily`. */
    title: "Daily challenge",
    streakOne: "1 day",
    streak: "{n} days",
    /** Today's daily is done: the streak, then the wait for the next one. `{time}` is whole hours, like "5h", or minutes under an hour. */
    next: "{streak} · next in {time}",
    /** `next` as screen readers hear it. `{time}` is spelled out, like "5 hours" or "12 minutes". */
    nextAria: "Streak: {streak}. Next daily in {time}.",
    hours: "{h}h",
    minutes: "{m}m",
    /** The squares under the HUD: how many of the day's items were asked so far. */
    askedAria: "{n} of {total} asked",
    /** The end of a run, in place of GAME OVER. */
    done: "DAILY DONE",
    /** The end's small squares and their count: items right of the day's set. */
    rightAria: "{n} of {total} right",
    count: "{n}/{total}",
    /** The end: the streak after this run, beside the flame. */
    day: "DAY {n}",
    /** A run that asked every item but ended after the day changed. */
    dayChanged:
      "The day changed before you finished, so this run didn't count.",
  },
  /**
   * Stik the stats coach: the hub and game over tips and their buttons.
   * {word} is a pack word, {n} a count, {game} a minigame's name.
   */
  coach: {
    guest: "Sign in and I'll keep your stats.",
    signIn: "SIGN IN",
    welcome: "Play a duel and I'll start your stats.",
    play: "PLAY",
    missed: "You've missed {word} {n} times this week.",
    missedOnce: "You've missed {word} once this week.",
    streak: "Keep your {n}-day streak: play today's daily.",
    streakOne: "Keep your streak going: play today's daily.",
    playDaily: "PLAY DAILY",
    best: "Your best in {game} is {n}. Can you beat it?",
    nudge: "Play a few rounds and I'll find you something to work on.",
    /** Got it down: {n} is how many words came off the missed list this week. */
    gotDown:
      "You've got {word} down. {n} words off your missed list this week!",
    gotDownOne:
      "You've got {word} down. That's off your missed list this week!",
    untried: "You haven't tried {game} yet.",
    tryIt: "TRY IT",
    /** Weaker direction: {language} is the pack's target language. */
    weakerToTarget:
      "You read {language} well, but recalling it is harder. Try meaning → word.",
    weakerToBase:
      "You recall {language} well, but reading it is harder. Try word → meaning.",
    /** Slow word: {n} is the median seconds the player takes to answer it right. */
    slow: "You know {word}, but it takes you {n} seconds. Quick rounds will speed it up.",
    /** Game over: {n} is the most right answers in a row this game. */
    overBest: "Your best game yet, with {n} right in a row.",
    overBestShort: "Your best game yet!",
    /** A daily challenge that counted: {right} of {total} right, day {n} of the streak. */
    overDaily: "{right} out of {total}. That's day {n} of your streak.",
    overMissedAgain: "{word} tripped you up again. It's in your practice list.",
    overMissed: "{word} got away this time. It's in your practice list now.",
    overGeneral: "Every round you play is saved in your Wordbook.",
    overGuestMissed:
      "{word} got away this time. Sign in and I'll keep it in your practice list.",
  },
  /** The error page, when a page or an action fails (offline, or the server broke). */
  error: {
    title: "Something went wrong",
    body: "Check your connection and try again.",
  },
  /** The 404 page, for a URL that isn't one of the game's pages. */
  notFound: {
    title: "404",
    body: "This page could not be found.",
    /** The browser tab's title; the screen itself says `title`. */
    pageTitle: "Page not found",
  },
  /** The Versus area at `/versus`; its room parts share `versus` below. */
  versusArea: {
    /** The page title. */
    title: "Versus",
    recordFailed:
      "Your versus record didn't load. Come back to this screen to try again.",
    wins: "W {n}",
    losses: "L {n}",
    /** Drawn Typing races, after the losses, shown only once there is one. */
    draws: "D {n}",
    /** The account's Versus rating in the current pack (#398), before the wins and losses. */
    rating: "RATING {n}",
    versusRival: "vs {name}",
    fullRecord: "FULL RECORD",
  },
  title: {
    play: "PLAY",
    choose: "Choose {name}",
    close: "Close",
    previous: "Previous minigame",
    next: "Next minigame",
    pageOf: "Minigame {n} of {total}",
    /** The button over the carousel that opens the settings dialog. */
    settings: "SETTINGS",
    howTo: "HOW TO PLAY",
    credits: "Credits",
    creditsTitle: "CREDITS",
    /** At the foot of the Credits dialog, to the Credits page. */
    allCredits: "All credits",
  },
  minigameInfo: {
    "word-strike": {
      description:
        "See a word, type its translation, hit Enter before time runs out.",
      steps: [
        "A word appears",
        "Type it in {language} and press Enter before time runs out",
        "A right answer fills the stage bar. Wrong or too slow breaks a heart",
      ],
      rule: "Switch the direction to practise both ways.",
    },
    "gap-guard": {
      description:
        "Fill the blank in a {language} sentence. Three choices, one is right.",
      steps: [
        "A sentence is missing one piece",
        "Pick the missing piece, or press 1, 2 or 3",
        "A right answer fills the stage bar. Wrong or too slow breaks a heart",
      ],
      rule: "",
    },
    "multiple-choice": {
      description:
        "See a word or its meaning and pick the right answer from four choices.",
      steps: [
        "A word or its meaning appears",
        "Pick the right answer, or press 1, 2, 3 or 4",
        "A right answer fills the stage bar. Wrong or too slow breaks a heart",
      ],
      rule: "Each round asks one way round or the other, picked at random.",
    },
    "sentence-building": {
      description:
        "See a sentence in your language and put the words of its {language} translation in order.",
      steps: [
        "A sentence appears, with its words shuffled below",
        "Tap the words in order, or press Enter on one. Backspace takes the last back",
        "Press CHECK. A right order fills the stage bar. Wrong or too slow breaks a heart",
      ],
      rule: "Sentences have 3 to 8 words.",
    },
    "matching-pairs": {
      description:
        "Twelve tiles, six words and their meanings. Pair each word with its meaning.",
      steps: [
        "Tap a word, or a meaning",
        "Tap the tile it pairs with",
        "Clear the board before time runs out. A wrong pair or no time breaks a heart",
      ],
      rule: "The time is for the whole board, and each new board gives you a little less. Clearing a board is a stage.",
    },
    "typing-race": {
      description:
        "Type {language} words or whole sentences against the clock, as fast and as accurately as you can.",
      steps: [
        "Type the words as fast as you can",
        "Space moves on to the next word, even with a mistake",
        "Right words before time runs out count",
      ],
      rule: "One minute, the same at every difficulty. Accents, capitals and punctuation must match.",
    },
    listening: {
      description:
        "Hear a word in {language} and pick what it means from four choices. Needs sound.",
      steps: [
        "A word is spoken",
        "Pick its meaning, or press 1, 2, 3 or 4",
        "A right answer fills the stage bar. Wrong or too slow breaks a heart",
      ],
      rule: "Press REPLAY or Space to hear the word again. Your time starts once it has been spoken.",
    },
  } satisfies Record<
    MinigameId,
    {
      description: string;
      steps: readonly [string, string, string];
      /** The minigame's own rule under the duel's; empty for none. */
      rule: string;
    }
  >,
  /** A duel's rules, under every round minigame's own. */
  sharedRules: {
    combo: "Right answers in a row build a combo: up to {cap}× points.",
    stages:
      "Get {hearts} right to fill the stage bar and reach the next stage. Each stage gives you {step} second less to answer.",
  },
  creditsLabel: "Word data:",
  sound: {
    buttonAria: "Sound effects",
    on: "Sound on",
    off: "Sound off",
    /** The account menu's SOUND row and its ON / OFF switch. */
    menu: "SOUND",
    menuOn: "ON",
    menuOff: "OFF",
  },
  account: {
    signIn: "SIGN IN",
    /** The top bar's SIGN IN from tablet up, and the guest menu's SIGN IN row on a phone. */
    signInAria: "Sign in",
    /** A guest's top bar corner on a phone: one button opening SOUND, LANGUAGE and SIGN IN. */
    guestMenuAria: "Menu: sound and sign in",
    panelTitle: "SIGN IN",
    panelBody:
      "Keep your best scores and word history on any device. You don't need an account to play.",
    /** The mobile app's sign-in body: the app has no guests (ADR 0008), so it never says play needs no account. */
    appPanelBody: "Keep your best scores and word history on any device.",
    continueWith: "CONTINUE WITH {provider}",
    providers: {
      google: "Google",
      github: "GitHub",
      discord: "Discord",
      apple: "Apple",
    },
    /** The email and password part, under the providers (#699). */
    email: {
      or: "or",
      email: "EMAIL",
      password: "PASSWORD",
      newPassword: "NEW PASSWORD",
      /** Email and password inside a sentence, as a sign-in method. */
      methodName: "Email",
      /** The panel's title in each state; SIGN IN is `panelTitle`. */
      titles: {
        signUp: "CREATE ACCOUNT",
        forgot: "FORGOT PASSWORD?",
        reset: "CHOOSE A NEW PASSWORD",
      },
      signIn: "SIGN IN",
      createAccount: "CREATE ACCOUNT",
      forgot: "FORGOT PASSWORD?",
      sendLink: "SEND LINK",
      save: "SAVE",
      /** The line under the form after a request (`EmailNotice`). */
      notices: {
        checkEmail: "Check your email: we've sent a link to confirm it.",
        linkSent: "If that email has an account, we've sent a link.",
        passwordSaved: "Password saved. Sign in with it.",
        wrong: "That email and password don't match.",
        confirmFirst:
          "Confirm your email first: we've sent the link again. Check your email.",
        tooShort: "Use at least 8 characters.",
        tooLong: "That password is too long.",
        badEmail: "That isn't an email address.",
        linkExpired: "That link has run out. Send a new one.",
        failed: "That didn't work. Try again.",
      },
    },
    keepGuest: "KEEP PLAYING AS A GUEST",
    signInFailed: "Sign-in didn't start. Try again, or pick another option.",
    accountAria: "Account: {name}",
    signInMethods: "SIGN-IN METHODS",
    /** The account page's email and password row; the address is shown beside it. */
    emailMethod: "EMAIL",
    linked: "LINKED",
    link: "LINK",
    linkAria: "Link {provider}",
    linkTaken:
      "That {provider} sign-in already has its own account, so it can't be linked to this one.",
    linkFailed: "Linking {provider} didn't work. Try again.",
    unlink: "UNLINK",
    unlinkAria: "Unlink {provider}",
    unlinkFailed: "Unlinking {provider} didn't work. Try again.",
    /** Better Auth's fresh-session check refused: the session is over a day old. */
    unlinkSignInAgain:
      "For safety, sign out and sign in again, then unlink {provider}.",
    /** The account menu's shortcuts, under the account's name. */
    menu: {
      dailyDone: "DONE",
      dailyDoneAria: "Daily: done for today",
      language: "LANGUAGE",
      account: "ACCOUNT",
    },
    /** The account page, `/account`. */
    page: {
      title: "ACCOUNT",
      /** The browser tab's title. */
      pageTitle: "Account",
      settingsAria: "Account settings",
    },
    signOut: "SIGN OUT",
    signOutFailed: "Signing out didn't work. Try again.",
    /** The account page's USERNAME, and the dialog that changes it. */
    username: {
      title: "USERNAME",
      change: "CHANGE",
      changeAria: "Change username",
      label: "Username",
      cancel: "CANCEL",
      save: "SAVE",
      saving: "SAVING…",
      problems: {
        short: "At least 3 characters.",
        long: "16 characters at most.",
        characters: "Use only letters A–Z, digits, spaces, - and _.",
        spaces: "No space at the start or end.",
        blocked: "That name isn't allowed. Try another.",
        taken: "Already taken. Try another.",
        failed: "Your username wasn't saved. Try again.",
      },
    },
    /** The account page's last button, and the dialog it opens. */
    delete: {
      button: "DELETE ACCOUNT",
      title: "DELETE YOUR ACCOUNT?",
      body: "This removes your scores, streak, Wordbook stats and Versus history for good.",
      cancel: "CANCEL",
      confirm: "DELETE ACCOUNT",
      deleting: "DELETING…",
      failed: "Your account wasn't deleted. Try again.",
      /** Better Auth's fresh-session check refused: the session is over a day old. */
      signInAgain:
        "For safety, sign out and sign in again, then delete your account.",
    },
  },
  versusRecord: {
    /** The versus record dialog's title. */
    title: "VERSUS RECORD",
    loading: "LOADING…",
    failed: "Your versus record didn't load. Close this and try again.",
    empty: "No versus matches yet",
    played: "PLAYED",
    won: "WON",
    lost: "LOST",
    /** Typing race matches that ended level, in the totals once there is one; DRAW on a recent match. */
    drawn: "DRAWN",
    draw: "DRAW",
    winRate: "WIN RATE",
    percent: "{n}%",
    /** The account's Versus rating in the current pack (#398). */
    rating: "RATING",
    headToHead: "HEAD-TO-HEAD",
    /** Head-to-head when every match so far was against a guest. */
    headToHeadNone: "Matches against other accounts show here.",
    wonLost: "{won} WON · {lost} LOST",
    recent: "RECENT MATCHES",
    /** Hearts left at the end: yours, then the rival's. */
    hearts: "{mine}–{theirs}",
    heartsAria: "Hearts left: you {mine}, rival {theirs}",
    rivalLeft: "RIVAL LEFT",
    youLeft: "YOU LEFT",
  },
  /** The emails the server sends (plain text, English only, ADR 0023). */
  emails: {
    confirm: {
      subject: "Confirm your email for {game}",
      body: "Open this link to confirm your email and sign in to {game}:\n\n{link}\n\nIf you didn't make an account, you can ignore this email.",
    },
    reset: {
      subject: "Choose a new {game} password",
      body: "Open this link to choose a new password for {game}:\n\n{link}\n\nIf you didn't ask for one, you can ignore this email.",
    },
    /** Someone made an account with an email that already has one (Better Auth tells only its owner). */
    existing: {
      subject: "You already have a {game} account",
      body: "Someone, maybe you, tried to make a {game} account with this email, but it already has one. Sign in the way you did before, or use FORGOT PASSWORD? on the sign-in panel to add a password:\n\n{link}\n\nIf it wasn't you, you can ignore this email.",
    },
  },
  versus: {
    createTitle: "CREATE A ROOM",
    /** Over the game grid, and over the direction switch beside it. */
    game: "GAME",
    direction: "DIRECTION",
    /** Typing race's WORDS / SENTENCES setting, in the room's settings panel. */
    text: "TEXT",
    /** The game grid's last card: the room draws a new game from the ticked ones for each match. */
    random: "RANDOM",
    /** The game grid's name while RANDOM is picked: its game cards tick the games it draws from. */
    gamesAria: "Games RANDOM draws from",
    createButton: "CREATE ROOM",
    /** Over CREATE ROOM: pairs the player with a stranger in the same language (an open room). */
    findButton: "FIND OPPONENT",
    findFailed: "Couldn't look for an opponent. Try again.",
    /** Beside the room code box, under the create panel. */
    joinTitle: "JOIN",
    codeLabel: "Room code",
    codePlaceholder: "BKTR",
    joinButton: "JOIN",
    working: "…",
    createFailed: "The room couldn't be made. Try again.",
    joinFailed: "Couldn't reach the room. Try again.",
    missing: "No room with that code",
    full: "This room is full",
    errorBody: "Check the code with your friend, or make a room of your own.",
    title: "VERSUS",
    /** The room tag over a versus room; <room> sets the code apart. */
    roomCode: "ROOM <room>{code}</room>",
    player: "PLAYER {n}",
    guest: "GUEST",
    ready: "READY",
    joined: "JOINED",
    waiting: "WAITING…",
    waitingBody: "Your friend joins with the code below.",
    /** The waiting room of an open room, in place of the code; the ellipsis is animated after it. */
    finding: "FINDING AN OPPONENT",
    findingDots: "…",
    findingBody: "Someone learning the same language will join here.",
    cancel: "CANCEL",
    /** An open room nobody joined has expired. */
    nobodyCame: "Nobody turned up",
    nobodyCameBody:
      "Nobody else was looking for a match. Try again in a while.",
    searchAgain: "SEARCH AGAIN",
    emptySlot: "Empty slot",
    codeHeading: "ROOM CODE",
    codeAria: "Room code {letters}",
    copyLink: "COPY LINK",
    shareLink: "SHARE LINK",
    copied: "COPIED!",
    shareTitle: "Race me in {game}",
    /** The mobile app's share sheet: the room's code and its web link. */
    shareMessage: "Race me in {game}! Room {code}: {url}",
    share: "SHARE",
    getReady: "GET READY",
    settings: "{minigame} · {difficulty}",
    connecting: "CONNECTING…",
    /** Feedback bands. {rival} is the other player's name. */
    youFirst: "FIRST! {rival} LOSES A HEART",
    rivalFirst: "{rival} GOT IT FIRST",
    /** Matching pairs: the band once a shared board ends; the taker's pairs come first. */
    boardWon: "YOU TAKE THE BOARD {mine}–{theirs}",
    boardLost: "{rival} TAKES THE BOARD {theirs}–{mine}",
    boardDraw: "DRAW {mine}–{theirs}",
    boardTimeDraw: "TIME UP · DRAW {mine}–{theirs}",
    /** A wrong pair holds this player off the shared board for a moment; the pips show how long. */
    wrongPair: "WRONG",
    lockoutAria: "Back in a moment",
    /** The pair counts in the HUD. */
    pairsAria: "{who}: {n, plural, one {# pair} other {# pairs}}",
    /** After a claimed tile's text, for screen readers. */
    yourPair: ", your pair",
    rivalPair: ", {rival}'s pair",
    lockedOut: "WRONG · YOU ARE OUT THIS ROUND",
    bothSlow: "TOO SLOW, BOTH OF YOU · IT WAS",
    bothWrong: "WRONG, BOTH OF YOU · IT WAS",
    youWin: "YOU WIN!",
    youLose: "YOU LOSE",
    vs: "VS",
    heartsLeft: "{n} HEARTS LEFT",
    oneHeartLeft: "1 HEART LEFT",
    rivalWins: "{rival} WINS",
    roundsWon: "ROUNDS WON",
    backToMenu: "BACK TO MENU",
    /** Game over's answer bar. {rival} is the other player's name. */
    rematch: "REMATCH",
    rematchNote: "Same room, fresh hearts.",
    rematchNoteRace: "Same room, a new text.",
    /** The room's settings: CHANGE opens the dialog (PLAYER 1 only); NEXT heads the line at game over. */
    change: "CHANGE",
    changeAria: "Change the room's game, difficulty and direction",
    settingsTitle: "ROOM SETTINGS",
    done: "DONE",
    next: "NEXT",
    /** Over REMATCH for PLAYER 2 after PLAYER 1 ({rival}) changed the settings at game over. */
    changedGame: "{rival} CHANGED THE GAME",
    changedSettings: "{rival} CHANGED THE SETTINGS",
    rivalWantsRematch: "{rival} WANTS A REMATCH",
    waitingForRival: "WAITING FOR {rival}…",
    rivalLeft: "RIVAL LEFT",
    /** Game over's tag when the other player left before the match was won. */
    rivalLeftTag: "RIVAL LEFT",
    /** Shown to a player who comes back after leaving or dropping out. */
    youLeft: "You left this room",
    youLeftBody:
      "Leaving before a match is won loses it. Make a new room to play again.",
  },
  wordbook: {
    title: "WORDBOOK",
    pageTitle: "Wordbook",
    /** FOCUS TODAY, over the list (board Wb52Focus): the focus items, the weak spot and PRACTISE. */
    focus: {
      title: "FOCUS TODAY",
      count: "{n, plural, one {# ITEM} other {# ITEMS}}",
      itemsLabel: "Items to practise",
      weakTitle: "WEAK SPOT",
      /** {kind} is a prompt kind as players see it (`kinds`, or "Korean to English"); {right} and {rest} are whole percents. */
      weakLine:
        "{kind}: {right}% right this week, against {rest}% for your other prompts.",
      kinds: { gap: "Gap sentences", matching: "Matching pairs" },
      practise: "PRACTISE",
      practiseAria: "Practise these {n} items",
      /** The disabled PRACTISE's name: a practice duel needs {n} items. */
      practiseTooFew:
        "PRACTISE needs {n} items to practise, and there {count, plural, one {is #} other {are #}}",
      nothing:
        "Nothing to practise yet. Play a few games and the items worth practising show up here each day.",
      /** DUE TODAY (board Wb56F): one button over the DUE items. */
      dueTitle: "DUE TODAY",
      /** {n} is the DUE count, following the search and filters. */
      practiseDue: "PRACTISE {n, number} DUE",
      /** Under PRACTISE N DUE: {min} whole minutes, {tomorrow} the items due tomorrow (left out at 0). */
      dueMeta:
        "ABOUT {min, number} MIN{tomorrow, plural, =0 {} other { · +# TOMORROW}}",
      practiseDueAria:
        "Practise {n, plural, one {# due item} other {# due items}}, about {min, plural, one {# minute} other {# minutes}}.{tomorrow, plural, =0 {} one { # more is due tomorrow.} other { # more are due tomorrow.}}",
      /** The disabled block's line: {n} items practice can ask, under the {need} it needs. */
      dueOff:
        "{n, plural, =0 {Nothing due right now.} other {# due, practice needs {need}.}}{tomorrow, plural, =0 {} other { +# tomorrow.}}",
      dueOffAria:
        "PRACTISE: {n, plural, =0 {nothing is due right now} other {# due, and practice needs {need}}}.{tomorrow, plural, =0 {} one { # more is due tomorrow.} other { # more are due tomorrow.}}",
      /** TROUBLE WORDS: the items the account keeps missing, over all time. */
      troubleTitle: "TROUBLE WORDS · ALL TIME",
      troubleRight: "{right, number} OF {total, number} RIGHT",
      /** Its latest {n} answers (2 or more) were misses. */
      troubleMissed: "MISSED THE LAST {n, number}",
      noTrouble: "No trouble words yet. Words you keep missing show up here.",
    },
    /** PROGRESS, over the list (board Wb52Progress): the label counts and two weekly charts. */
    progress: {
      title: "PROGRESS",
      weeks: "LAST {n} WEEKS",
      firstWeek: "FIRST WEEK",
      /** A label count's name; {label} is the label in lower case. */
      countAria: "{n} {label}: show them",
      /** Under the DUE count: items not due now that come due within 24 hours. */
      tomorrow: "+{n, number} TOMORROW",
      /** The DUE count's name when items come due tomorrow. */
      dueTomorrowAria: "{n} due, {tomorrow} more tomorrow: show them",
      solid: "SOLID ITEMS",
      right: "RIGHT ANSWERS",
      percent: "{n}%",
      /** This week's value when it had no answers. */
      none: "–",
      change: "{n, number, ::sign-always} THIS WEEK",
      /** {first} and {last} are the oldest and newest weeks' values, {weeks} the oldest week's age in weeks. */
      solidAria:
        "Solid items by week, from {first} {weeks, plural, one {last week} other {# weeks ago}} to {last} this week",
      rightAria:
        "Share of right answers by week, from {first} {weeks, plural, one {last week} other {# weeks ago}} to {last} this week",
      /** A week with no answers, read out in `rightAria`. */
      noAnswers: "no answers",
      /** The oldest bar's label: {n} is its age in weeks. */
      weeksAgo: "{n, plural, one {LAST WEEK} other {# WEEKS AGO}}",
      thisWeek: "THIS WEEK",
      firstWeekBody:
        "Your solid items and accuracy show week by week here once you have played for a week.",
      /** The link to the Progress page. */
      allProgress: "ALL PROGRESS",
    },
    /** The account menu's Wordbook row, which shows the missed count as a bare number. */
    missedRowAria: "Wordbook: {n} missed words",
    missedRowAriaOne: "Wordbook: 1 missed word",
    gameOverLink: "OPEN WORDBOOK",
    /** The search box and the Game, Difficulty, When and Run filters; each group has a visible label. */
    search: "Search words",
    gameFilter: "Game",
    difficultyFilter: "Difficulty",
    /** The button that opens the filters dialog; the count of filters on follows it. */
    filterButton: "FILTER",
    /** FILTER's name for screen readers while filters are on. */
    filterOn: "FILTER: {n} on",
    /** The web's filters dialog: Game and Difficulty. */
    filterTitle: "FILTERS",
    /** The row holding the search and FILTER, named for screen readers. */
    toolsLabel: "Search and filters",
    filterAll: "ALL",
    /** A tab's or label group's count while filtered: how many match, of how many in all. */
    filteredCount: "{n}/{total}",
    /** What screen readers hear for a label group's count. */
    groupCountAria: "{n, plural, one {# item} other {# items}}",
    /** What screen readers hear for a label group's count while filtered. */
    groupFilteredAria: "{n} of {total, plural, one {# item} other {# items}}",
    noMatchesTitle: "NO MATCHES",
    noMatchesBody: "No word fits these filters.",
    clearFilters: "CLEAR FILTERS",
    /** The icon button that downloads the Wordbook as an Anki deck (.apkg): its name and tooltip. */
    ankiExport: "Export to Anki",
    /** The export button's name while the deck is being made. */
    ankiExporting: "Exporting to Anki…",
    /** The disabled export button's name while the filters match no items. */
    ankiExportNone: "Export to Anki: no words match the filters",
    ankiExportError:
      "Couldn't make the Anki deck. Check your connection and try again.",
    /** Inside the exported deck: the cloze note type's name, and the deck's description in Anki. */
    ankiClozeType: "{game} Cloze",
    ankiDeckDesc: "Words from the {game} Wordbook, exported {date}.",
    /** The labels spaced repetition gives each item (#590), as group headers. */
    labels: {
      due: "DUE",
      learning: "LEARNING",
      new: "NEW",
      solid: "SOLID",
    } satisfies Record<Label, string>,
    /** The line after each label's header, on wide screens. */
    labelLines: {
      due: "Time to see it again",
      learning: "Getting there",
      new: "Barely seen",
      solid: "Right reliably",
    } satisfies Record<Label, string>,
    /** Under a group's first rows; {n} is how many it adds, up to 20. */
    showMore: "SHOW {n} MORE",
    /** A row's stat, by its label: a missed DUE item, any other DUE item's recall chance, a NEW item's answers. */
    missedMeta: "MISSED",
    recallMeta: "{n}% RECALL",
    seenMeta: "{n, plural, one {SEEN ONCE} other {SEEN # TIMES}}",
    lastSeen: "LAST SEEN {when}",
    why: {
      dueRecall: "{n}% chance you remember it now.",
      dueMissed: "Missed on {at, date, ::dMMM}.",
      new: "Answered {n, plural, one {once} other {# times}} so far.",
      solidDays: "Should stay with you about {n} days.",
      solidWeeks:
        "Should stay with you about {n, plural, one {a week} other {# weeks}}.",
      solidMonths:
        "Should stay with you about {n, plural, one {a month} other {# months}}.",
      learning: "Due again in {n, plural, one {# day} other {# days}}.",
    },
    rightOf: "{right} OF {total} RIGHT",
    firstSeen: "FIRST SEEN",
    seconds: "{n}s",
    none: "-",
    /** An opened row's word card (round 55, M3 · final): the recall chance, four facts and BY GAME. */
    card: {
      howWell: "HOW WELL YOU KNOW IT",
      percent: "{n}%",
      chance: "chance you get it right today",
      right: "RIGHT",
      rightOf: "of {total}",
      streak: "STREAK",
      inARow: "in a row",
      lastPlayed: "LAST PLAYED",
      byGame: "BY GAME",
      lastAnswers: "LAST {n, plural, one {ANSWER} other {# ANSWERS}}",
      typical: "TYPICAL",
      /** A BY GAME row's count, and the count of the row that trips the player up. */
      gameCount: "{right} of {total} right",
      gameCountWeak: "{right} of {total} right · trips you up",
      /** A dot chart's name for screen readers: {answers} lists each answer, oldest first. */
      chartAria:
        "Last {n, plural, one {answer} other {# answers}}, oldest first: {answers}",
      /** A right answer's dot, named by its time ("1.7s"). */
      dotRight: "right in {time}",
      /** A dot's details, shown on a long press in the mobile app and read as its name: "21 NOV, Word Strike to Korean: right in 1.7s". */
      dotDetail: "{day}, {way}: {answer}",
      keyRight: "right, higher is slower",
    },
    /** A direction, by the language answered in. */
    toLanguage: "to {language}",
    outcomes: {
      correct: "right",
      wrong: "wrong",
      timeout: "too slow",
    } satisfies Record<Reason, string>,
    /** A game with its direction, "Word Strike to Korean". */
    gameWay: "{game} {direction}",
    loading: "LOADING…",
    loadFailed: "Your Wordbook didn't load.",
    retry: "TRY AGAIN",
    guestTitle: "KEEP A WORDBOOK",
    guestBody:
      "Sign in and every word you answer goes in your Wordbook: the ones you keep missing, and the ones you know best. You can still play as a guest.",
    emptyTitle: "NO WORDS YET",
    emptyBody:
      "Play a duel and the words you answer show up here: the ones to practise, and the ones you know best.",
    play: "PLAY",
  },
  /** The Progress page (#596): one pack's charts over a window, opened from the Wordbook's PROGRESS. */
  progressPage: {
    pageTitle: "Progress",
    title: "PROGRESS",
    /** {date} is the account's first round in the pack. */
    since: "PLAYING SINCE {date}",
    firstWeekSince: "FIRST WEEK · SINCE {date}",
    windowLabel: "Time window",
    windows: { "4w": "4 WEEKS", "3m": "3 MONTHS", all: "ALL TIME" },
    /** What one point of the charts is, in each window, read in captions and chart names. */
    per: {
      "4w": "each day for the last 4 weeks",
      "3m": "each week for the last 3 months",
      all: "each month since your first game",
    },
    /** The axis's newest end in each window. */
    now: { "4w": "TODAY", "3m": "THIS WEEK", all: "THIS MONTH" },
    /** A change over the window; {n} is items or points. */
    change: {
      "4w": "{n, number, ::sign-always} IN 4 WEEKS",
      "3m": "{n, number, ::sign-always} IN 3 MONTHS",
    },
    secondsChange: {
      "4w": "{n, number, ::sign-always .0}s IN 4 WEEKS",
      "3m": "{n, number, ::sign-always .0}s IN 3 MONTHS",
    },
    pointsChange: "{n, number, ::sign-always}",
    firstWeek: "FIRST WEEK",
    count: "{n, number}",
    percent: "{n}%",
    seconds: "{n, number, ::.0}s",
    /** SPEED's axis ends, in whole seconds. */
    axisSeconds: "{n}s",
    /** A figure with no answers behind it. */
    none: "–",
    /** A point with no answers, read out in a chart's name. */
    noAnswers: "no answers",
    tooSlow: "{n}% TOO SLOW",
    solid: {
      name: "SOLID ITEMS",
      caption: "Solid items, {per}.",
      meaning:
        "An item is SOLID when every way you have answered it should stay with you for 3 weeks or more. Higher is better.",
      aria: "Solid items, {per}, from {first} to {last}",
    },
    right: {
      name: "RIGHT ANSWERS",
      caption: "Share of your answers that were right, {per}.",
      /** After the caption, in each window. */
      gaps: {
        "4w": "A day without play has no bar.",
        "3m": "A week without play has no bar.",
        all: "A month without play has no bar.",
      },
      meaning:
        "Every game counts except Typing race; wrong or too slow is a miss. Higher is better.",
      aria: "Share of right answers, {per}, from {first} to {last}",
    },
    speed: {
      name: "SPEED",
      timeKey: "AVERAGE TIME, SECONDS (LEFT)",
      slowKey: "TOO SLOW, % OF ANSWERS (RIGHT)",
      caption:
        "Average time of your right answers (bars) and share of answers too slow (squares), {per}.",
      meaning:
        "Too slow: time ran out before you answered. Lower is better for both.",
      aria: "Average answer time, {per}, from {first} to {last}; too slow from {firstSlow} to {lastSlow}",
    },
    coverage: {
      name: "PACK COVERAGE",
      solidKey: "SOLID",
      seenKey: "SEEN, NOT SOLID YET",
      unseenKey: "NOT SEEN YET",
      /** {seen} and {solid} are percents of the tier's {size} items. */
      stat: "SEEN {seen}% · SOLID {solid}% · {size, number} ITEMS",
      aria: "{tier}: {seen, number} of {size, number} items seen, {solid, number} solid",
      caption: "How much of this pack you have met, by difficulty.",
      meaning:
        "Seen: answered at least once outside Typing race. Solid: SOLID now. It doesn't follow the window.",
    },
    /** The breakdown table under the charts (#605, board Pg53DTable). */
    breakdown: {
      name: "BREAKDOWN",
      switchLabel: "Break down by",
      by: { game: "GAME", difficulty: "DIFFICULTY", prompt: "PROMPT" },
      /** {window} is `windowText`'s; {per} is `per`'s. */
      caption:
        "Solid items now, with the change this week; right answers (and their change this week) and speed over {window}. Each small chart is solid items, {per}. Open a row for its charts with captions.",
      windowText: {
        "4w": "the last 4 weeks",
        "3m": "the last 3 months",
        all: "all time",
      },
      solidHead: "SOLID",
      rightLabel: "RIGHT",
      rightHead: "RIGHT · {window}",
      speedHead: "SPEED · {window}",
      sparkHead: {
        "4w": "SOLID, EACH DAY",
        "3m": "SOLID, EACH WEEK",
        all: "SOLID, EACH MONTH",
      },
      /** A change this week; the dash before a row's second week. */
      change: "{n, select, 0 {±0} other {{n, number, ::sign-always}}}",
      noChange: "—",
      changeAria: "{change} this week",
      slow: "{n}% SLOW",
      notPlayed: "NOT PLAYED YET",
      /** A row's name in its charts' captions: {name} is a game, a difficulty or a prompt kind. */
      inGame: "in {name}",
      inDifficulty: "in {name} items",
      inPrompt: "in {name} prompts",
      /** {per} is `per`'s, after `inGame` and the like. */
      per: "{where}, {per}",
      ends: "{first} → {last}",
      solidCaption: "Solid items {where}, {per}.",
      rightCaption: "Share of answers right {where}, {per}.",
      speedCaption:
        "Average time of right answers (bars) and share too slow (squares) {where}, {per}.",
      firstWeek: "Starts after your first week.",
      foot: {
        game: "Typing race isn't counted: typing a word you can see isn't remembering it. Daily, practice, Gauntlet, versus and Arena rounds count under their game, and an item counts in every game it was played in.",
        difficulty:
          "Difficulty is the item's tier, as the Wordbook's Difficulty filter names it.",
        /** {listening} is the target to base prompt kind, "Korean to English". */
        prompt:
          "Listening counts under {listening}; Sentence building under gap sentences. A prompt row counts SOLID cards: one item can be solid one way and not another.",
      },
    },
    firstWeekChart: "This chart starts once you have played for a week.",
    loading: "Loading your progress",
  },
  /** The public language page (`/learn/korean`). Counts and samples come from the pack. */
  learn: {
    /** The logo link to `/`; starts with the visible name (WCAG 2.5.3). */
    logoAria: "{game} home",
    free: "FREE · NO SIGN-UP",
    /** Above the language's own name; {language} and {base} are English names. */
    eyebrow: "LEARN {language} · FROM {base}",
    /** {counts} is a list of the parts below that the pack has. */
    lead: "Duel a pixel rival with {counts}. Every right answer breaks one of its hearts.",
    words: "{n, number} {language} words",
    sentences: "{n, number} sentences",
    grammar: "{n, number} grammar points",
    play: "PLAY",
    games: "{n, number} GAMES",
    /** One line per minigame card, under its name. */
    gameLines: {
      "word-strike": "Type the translation",
      "gap-guard": "Pick the missing piece",
      "multiple-choice": "One of four is right",
      "matching-pairs": "Pair words and meanings",
      "sentence-building": "Put the words in order",
    },
    /** The Matching Pairs sample's tiles, as a screen reader hears them. */
    pairsLabel: "Word and meaning tiles",
    wordsHeading: "WORDS BY DIFFICULTY",
    /** A difficulty's count, as the card shows it. */
    tierCount: "{n, number}",
    /** A difficulty's count, as a screen reader hears it. */
    wordsCount: "{n, number} words",
    grammarHeading: "{n, number} GRAMMAR POINTS, SUCH AS",
    otherLanguages: "Other languages",
  },
  /** The Privacy Policy and Terms of Service: their titles and the links to them. Their prose sits in their pages. */
  legal: {
    privacyTitle: "Privacy Policy",
    termsTitle: "Terms of Service",
    /** The quiet links under the hub cards and the language step. */
    linksLabel: "Legal",
    privacyLink: "Privacy",
    termsLink: "Terms",
    creditsLink: "Credits",
    creditsTitle: "Credits",
    /** The one line at the top of the Credits page; {game} is GAME_NAME. */
    creditsThanks:
      "{game} is built on the work of the people and projects below. Thank you.",
    creditsPacks: "LANGUAGE PACKS",
    creditsLibraries: "LIBRARIES",
    creditsFonts: "FONTS",
    /** A pack source on the Credits page; <link> links to it. */
    creditSource: "{author}, <link>{name}</link> ({licence})",
    /** A library or font on the Credits page; <link> links to it, when it has a page. */
    creditItem: "<link>{name}</link> ({licence})",
    /** The sign-in dialog's consent line; <terms> and <privacy> are links. */
    consent:
      "By signing in you agree to the <terms>Terms</terms> and <privacy>Privacy Policy</privacy>.",
    lastUpdated: "Last updated: {date}",
  },
  /**
   * What search engines and link previews show: page titles, meta
   * descriptions and the share card. `{game}` is GAME_NAME, `{languages}`
   * every pack's target language from the registry. Never shown on a screen.
   */
  seo: {
    homeTitle: "{game} · Vocabulary duels in {languages}",
    homeDescription:
      "{game} is a free pixel-art duel for vocabulary practice in {languages}. Right answers break the rival's hearts. No sign-up needed.",
    playDescription:
      "Duel the CPU rival in {count} minigames, {wordStrike} and {gapGuard} among them, or run the {gauntlet}, at {difficulties} difficulty levels.",
    privacyDescription:
      "What {game} keeps about you, why, who processes it, and how to delete your account and its data.",
    learnTitle: "Learn {language} vocabulary with arcade word games",
    learnDescription:
      "Practise {language} vocabulary free in {game}: duel a pixel rival in arcade word games at {difficulties} difficulty levels. No sign-up needed.",
    creditsDescription:
      "Thanks and licences for the word lists, libraries and fonts {game} is built from.",
    termsDescription:
      "The rules for playing {game}: accounts, fair play in Versus, and what the free service promises.",
    /** The share card's line under the name. */
    tagline: "Vocabulary duels in {languages}",
    cardAlt: "{game}: vocabulary duels in {languages}",
  },
} as const;

/** Literal text widened to `string`, keeping the shape: objects, tuples and keys. */
type Widen<T> = T extends string
  ? string
  : { readonly [K in keyof T]: Widen<T[K]> };

/** One interface language's messages: the English set's shape, with any wording. */
export type InterfaceText = Widen<typeof en>;
