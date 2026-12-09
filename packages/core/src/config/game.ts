import type { RoundMinigameId } from "../game/minigames/shared/ids.ts";

/** Display name of the game. Rename here. */
export const GAME_NAME = "Fluency Arcade";

/** Language pack on a first visit, and whenever the remembered choice is missing or unknown (ADR 0011). */
export const DEFAULT_PACK_ID = "ko-en";

/**
 * Browser storage keys for the settings (ADR 0011): the difficulty and
 * direction the Single player area and a new versus room use, and whether
 * sound effects play.
 */
export const SETTING_KEYS = {
  difficulty: "word-duel:difficulty",
  direction: "word-duel:direction",
  /** The games a RANDOM versus room draws from. */
  randomGames: "word-duel:random-games",
  /** Sound effects on or off (ADR 0016). */
  sound: "word-duel:sound",
  /** The Gauntlet mode last picked: NORMAL or ULTRA. */
  gauntletMode: "word-duel:gauntlet-mode",
  /** Typing race's text: WORDS or SENTENCES. */
  raceText: "word-duel:race-text",
} as const;

/** Solo duel rules. */
export const RULES = {
  startHearts: 3,
  /** A solo duel's fuse shortens by this much each stage, from its game's start (`FUSE`) down to its floor. */
  fuseStepMs: 1_000,
  /** Options in a Multiple choice round: the right one and the wrong ones. */
  choiceOptions: 4,
  /** Sentence building uses gap sentences of this many words, so rounds stay quick and tiles fit on a phone. */
  sentenceWords: { min: 3, max: 8 },
  pointsPerHit: 10,
  comboCap: 5,
  stageBonus: 50,
  /** How long the correct answer is shown after a miss or timeout. */
  revealMs: 1_500,
  /** Short pause after a right answer so the effects can play. */
  hitPauseMs: 650,
  /** How long the STAGE band is held after the right answer that clears a stage. */
  stageClearMs: 1_300,
  /** Countdown before the first round: 3, 2, 1, then GO. */
  countdownFrom: 3,
  countdownBeatMs: 700,
  countdownGoMs: 500,
} as const;

/** Number of segments in the fuse bar (5% steps). */
export const FUSE_SEGMENTS = 20;

/** The fuse ticks once for each segment lost from this many left down to the last (a quarter of the fuse). */
export const FUSE_TICK_FROM = 5;

/**
 * Each minigame's fuse, fitted to how long its rounds take to answer:
 * `soloStartMs` starts a solo duel (one `RULES.fuseStepMs` shorter each
 * stage), and is a Gauntlet round's at Easy; `gauntletMs` is a Gauntlet
 * round's at Normal and Difficult (shortening on through Difficult, see
 * `GAUNTLET.hardStepMs`); and neither goes below `floorMs`. Matching
 * pairs' times are per pair: its board's one fuse is worked out from them
 * (`boardFuseMs`). Versus keeps its own (`VERSUS`).
 */
export const FUSE = {
  "word-strike": {
    soloStartMs: 9_000,
    gauntletMs: { normal: 8_000, hard: 7_000 },
    floorMs: 4_000,
  },
  "gap-guard": {
    soloStartMs: 10_000,
    gauntletMs: { normal: 9_000, hard: 8_000 },
    floorMs: 5_000,
  },
  "multiple-choice": {
    soloStartMs: 7_000,
    gauntletMs: { normal: 6_000, hard: 5_000 },
    floorMs: 3_000,
  },
  "matching-pairs": {
    soloStartMs: 10_000,
    gauntletMs: { normal: 9_000, hard: 8_000 },
    floorMs: 4_000,
  },
  "sentence-building": {
    soloStartMs: 15_000,
    gauntletMs: { normal: 13_000, hard: 11_000 },
    floorMs: 8_000,
  },
  listening: {
    soloStartMs: 11_000,
    gauntletMs: { normal: 10_000, hard: 9_000 },
    floorMs: 5_000,
  },
} as const satisfies Record<
  RoundMinigameId,
  {
    soloStartMs: number;
    gauntletMs: Record<"normal" | "hard", number>;
    floorMs: number;
  }
>;

/** A solo duel's fuse at this stage: its game's start, one step shorter each stage, down to its floor. */
export function fuseForStage(game: RoundMinigameId, stage: number): number {
  const { soloStartMs, floorMs } = FUSE[game];

  return Math.max(floorMs, soloStartMs - (stage - 1) * RULES.fuseStepMs);
}

/** Wordbies' id where an account keeps a best score per pack, beside the minigames' ids. */
export const WORDBIES_ID = "wordbies";

/** The minigame id an Arena match's duels are kept under in word history. */
export const ARENA_ID = "arena";

/**
 * Wordbies runs (#595): endless waves of Wordbies walking at Stik. Each wave
 * sends more of them, walking faster and arriving closer together, down to a
 * floor. Tuned by play.
 */
export const WORDBIES = {
  hearts: 3,
  /** Wordbies in wave 1, and how many more each wave sends. */
  firstWave: 5,
  waveStep: 2,
  /** A Wordbie's walk across the scene to Stik: wave 1's, the step each wave takes off, and the floor. */
  walkMs: 14_000,
  walkStepMs: 1_000,
  walkFloorMs: 6_000,
  /** Time between two Wordbies setting off: wave 1's, the step each wave takes off, and the floor. */
  spawnGapMs: 2_800,
  spawnStepMs: 200,
  spawnFloorMs: 1_200,
  /** Wordbies on screen at once; the next waits for one to go. */
  maxOnScreen: 5,
  /** Two Wordbies closer than this share of the walk are close enough for their word tags to meet. */
  tagNear: 0.35,
  /** The heights a word tag can sit at: on its Wordbie, then one tag higher each level. */
  tagLevels: 3,
  /** How long a wrong answer locks the input. */
  stunMs: 500,
  /** How long the WAVE band shows before the next wave sets off. */
  waveBandMs: 1_800,
  /** A knockout's frames on the sprite sheet: hit flash, stagger, crumble, pages, dust. */
  knockoutMs: 600,
  /** The share of its walk before a Wordbie's tag shows the first letter of its answer (#663). */
  hintFrom: 0.5,
  /** How long a Wordbie that reached Stik stays there with its answer on a red tag. */
  missTagMs: 1_500,
} as const;

/** Versus rules (ADR 0012). Hearts and the fuse's step are the solo ones. */
export const VERSUS = {
  /** A round's fuse with no heart broken yet, and the floor it shortens to (one game for all, unlike solo's `FUSE`). */
  fuseStartMs: 10_000,
  fuseMinMs: 4_000,
  /** Room code letters: consonants that can't be misread (no I, O, L, Y or vowels, so no words). */
  codeLetters: "BCDFGHJKMNPQRSTVWXZ",
  codeLength: 4,
  /** A room nobody has joined expires after this long. */
  waitMs: 30 * 60_000,
  /** A seat missing from presence isn't taken for gone this soon (an open room's maker since it opened, a joined room's seats since the first prompt): their browser may still be connecting. */
  connectGraceMs: 15_000,
  /** While waiting in an open room, the browser asks the server this often to pair it with an older one. */
  searchRetryMs: 10_000,
  /** A joined room's code stays taken for this long while a match is on. */
  matchMs: 3 * 60 * 60_000,
  /** A room closes this long after its last match ended, unless a rematch starts. */
  closeMs: 10 * 60_000,
  /** A rematch's first prompt shows this long after the countdown is dealt, so both browsers hear of it first. */
  rematchLeadMs: 800,
  /** The joined player card shows this long before the countdown starts. */
  getReadyMs: 1_200,
  /** How long a round's outcome stays on screen before the next prompt. */
  roundPauseMs: 1_800,
  /** A round a poll ends this long after its time ran out is reported as late: polls come every few seconds, so rounds aren't advancing. */
  lateRoundMs: 10_000,
  /** Matching pairs: a wrong pair holds that player off the shared board this long. */
  pairLockoutMs: 2_000,
  /** Longest player name shown; longer names are cut. */
  maxNameLength: 24,
  /** Most rounds dealt in one room, far more than a duel can last. */
  maxRounds: 200,
  /** The versus record shows a win rate once this many matches are played, so one win doesn't read as 100%. */
  recordWinRateFrom: 5,
  /** Rival accounts shown in the versus record's head-to-head. */
  recordHeadToHead: 10,
  /** Recent matches shown in the versus record. */
  recordRecent: 10,
} as const;

/** The versus fuse: its start, 1 s shorter for every heart broken so far, down to its floor. */
export function versusFuse(heartsBroken: number): number {
  return Math.max(
    VERSUS.fuseMinMs,
    VERSUS.fuseStartMs - heartsBroken * RULES.fuseStepMs,
  );
}

/** The countdown's length, 3, 2, 1 and GO. */
export const COUNTDOWN_MS =
  RULES.countdownFrom * RULES.countdownBeatMs + RULES.countdownGoMs;

/** Difficulties in switch order, and the highest item tier each draws (ADR 0009). */
export const DIFFICULTIES = ["easy", "normal", "hard"] as const;
export const DEFAULT_DIFFICULTY = "normal";
export const MAX_TIER = { easy: 1, normal: 2, hard: 3 } as const;

/** Gauntlet's modes in switch order: NORMAL first, the one a first visit gets. */
export const GAUNTLET_MODES = ["normal", "ultra"] as const;

/**
 * Gauntlet runs: a random minigame each round until the hearts run out.
 * Everyone climbs the same difficulty ladder in the same direction, at the same
 * fuse for each round, so runs compare fairly.
 */
export const GAUNTLET = {
  /** Hearts a run starts with; none come back. */
  hearts: { normal: 3, ultra: 1 },
  /** Rounds played at Easy, and up to the end of Normal; Difficult after that. */
  easyRounds: 10,
  normalRounds: 20,
  /** Through Difficult, each game's fuse (`FUSE`) shortens by this much every this many rounds, down to its floor. */
  hardStepMs: 500,
  hardStepRounds: 10,
  /** How long a round's start band (its number and game) shows before the round. */
  introMs: 1_300,
  /** Every round asks this way: Word Strike's solo default. */
  direction: "toTarget",
} as const;

/** Typing race runs. */
export const RACE = {
  /** One clock for the whole run, the same at every difficulty, so WPM compares between runs. */
  runMs: 60_000,
  /** The longest the board holds at 0:00 while game over's tip is still being read (a slow network), so Stik's strip has its size when the board appears. */
  tipHoldMs: 1_500,
  /** Words dealt ahead of the caret; more are dealt whenever fewer are left. */
  wordsAhead: 60,
  /** Versus: the words dealt for a race, more than anyone can type in a run, since both play the same text. */
  versusWords: 300,
  /** Versus: a player's progress lane is full at this many words finished. */
  laneWords: 60,
} as const;

/** Word Strike's directions, in switch order: base → target is a first visit's. */
export const DIRECTIONS = ["toTarget", "toBase"] as const;
export const DEFAULT_DIRECTION = "toTarget";

/** Typing race's texts, in switch order: WORDS (a first visit's) or SENTENCES. */
export const RACE_TEXTS = ["words", "sentences"] as const;

/** Matching pairs boards. */
export const MATCH = {
  /** Pairs on a full board: 12 tiles. */
  pairsPerBoard: 6,
  /** Versus: a board ends once a player has this many of its pairs, since the other can't catch up. */
  pairsToWin: 4,
  /** A board's one fuse is this share of Matching pairs' round fuse for each pair on it. */
  fuseShare: 0.5,
} as const;

/** Listening's speech (the browser's own voices). */
export const LISTENING = {
  /** With no voice reported by then, the browser has none and the Listening card stays away. */
  voicesWaitMs: 1000,
  /** The fuse starts by then if the browser never reports the first saying finished. */
  firstSayingMaxMs: 2000,
} as const;

/** The fuse for a whole Matching pairs board, from the stage's round fuse (it shortens by stage like any fuse). */
export function boardFuseMs(roundFuseMs: number, pairs: number): number {
  return Math.round(roundFuseMs * pairs * MATCH.fuseShare);
}

/** Missed items an account needs before it can start a practice duel. */
export const PRACTICE_MIN_MISSED = 5;

/** The wordbook page. */
export const WORDBOOK = {
  /** Newest rounds read for one item's details. */
  roundsRead: 2_000,
  /** Longest search the Wordbook's search box and URL take. */
  searchMax: 100,
  /** How long the browser keeps an opened row's stats before asking again. */
  statsFreshMs: 5 * 60_000,
  /** An item answered fewer times than this (outside Typing race) is NEW. */
  newUnder: 3,
  /** Days of stability every card of an item needs for SOLID (Anki calls a card mature at 21). */
  solidDays: 21,
  /** Rows each label's group shows before SHOW 20 MORE, and how many that adds. */
  groupFirst: 5,
  groupMore: 20,
  /** Days in one of PROGRESS's weeks and in the weak spot's week: rolling, ending now. */
  weekDays: 7,
  /** Hours ahead PROGRESS's due tomorrow count looks: the next 24, whatever the time zone. */
  tomorrowHours: 24,
  /** Weeks PROGRESS's charts draw at most, this week last. */
  chartWeeks: 6,
  /** Answers a prompt kind needs in the week to count for FOCUS TODAY's weak spot. */
  focusWeakAnswers: 10,
  /** Points of right answers FOCUS TODAY's weak spot sits at least below the rest of the week's answers. */
  focusWeakGap: 10,
  /** Most focus items FOCUS TODAY picks: as many as a practice duel needs. */
  focusItems: PRACTICE_MIN_MISSED,
  /** Most DUE items FOCUS TODAY's PRACTISE asks at once, lowest recall chance first. */
  duePracticeMax: 20,
  /** Days of right answers the average answer time behind ABOUT N MIN reads. */
  answerTimeDays: 30,
  /** The answer time ABOUT N MIN assumes with no right answers in those days. */
  answerTimeMs: 5_000,
  /** Answers (Typing race aside) an item needs before it can be a trouble word. */
  troubleAnswers: 4,
  /** The highest share right, 0 to 1, a trouble word has. */
  troubleRight: 0.5,
  /** Most trouble words FOCUS TODAY lists. */
  troubleWords: 5,
  /** Misses in a row, ending at the latest answer, before a trouble word says MISSED THE LAST N. */
  troubleMissedLast: 2,
  /** Latest answers an opened row's BY GAME dot charts show, across its games. */
  historyAnswers: 20,
  /** The answer times at the bottom and top of a BY GAME dot chart; quicker and slower answers sit at its edges. */
  chartFastMs: 1_000,
  chartSlowMs: 4_000,
  /** An opened row's recall chance under this shows in red. */
  recallLowUnder: 0.6,
  /** Points of right rate a BY GAME row sits below the best row to trip the player up. */
  weakSpotGap: 30,
  /** Answers both rows need before one can trip the player up. */
  weakSpotAnswers: 3,
} as const;

/** Caps on a duel sent to word history; the server rejects anything larger. */
export const HISTORY_LIMITS = {
  maxRounds: 1_000,
  /** Longest answer kept; longer answers are cut before sending. */
  maxGivenLength: 200,
} as const;

/** Items in each pack's daily challenge: the same list for every player on a UTC day. */
export const DAILY_ITEMS = 10;

/** Stik the stats coach: the hub tip's window, and the coach bubble's timings (design round 33). */
export const COACH = {
  /**
   * On a phone, a hub tip this many characters or shorter keeps its button
   * beside it: about three lines, Stik's height in the strip. A longer one
   * puts the button under the text.
   */
  besideChars: 48,
  /** Misses count toward "this week" over this many days back. */
  weekDays: 7,
  /** Got it down: a once-missed word right this many times in a row, the last of them this week. */
  gotDownStreak: 3,
  /** Weaker direction: rounds of each direction counted over this many days... */
  directionDays: 30,
  /** ...at least this many of each... */
  directionRounds: 20,
  /** ...with one direction's right-answer rate this many points lower. */
  directionGap: 15,
  /** Slow word: right answers counted over this many days... */
  slowDays: 14,
  /** ...at least this many of them... */
  slowRights: 3,
  /** ...with a median answer time of this many ms or more. */
  slowMs: 4000,
  /** The loading dots stay up at least this long, so they never flash. */
  dotsMinMs: 500,
  /** The bubble opens from the dots to full size. */
  openMs: 300,
  /** The tip types in at this many ms a character... */
  charMs: 32,
  /** ...but never takes longer than this for the whole tip. */
  typeMaxMs: 1200,
  /** The button fades up this long after the last character... */
  buttonDelayMs: 120,
  /** ...over this long. */
  buttonMs: 240,
} as const;

/** How long a username may be, in characters (#364). */
export const USERNAME = { min: 3, max: 16 } as const;

/** The Versus rating (#398): Elo per account and language pack, moved only by rated matches (rooms FIND OPPONENT made). */
export const VERSUS_RATING = {
  /** Every account's rating before its first rated match in a pack. */
  start: 1200,
  /** K for an account's first this-many rated matches in a pack... */
  newMatches: 20,
  newK: 32,
  /** ...then this K. */
  settledK: 16,
} as const;

/** Challenge ratings (#513, ADR 0024): Elo per item and prompt kind, per language pack. */
export const CHALLENGE_RATING = {
  /** The seed of a pack's easiest tier... */
  seedEasiest: 800,
  /** ...and its hardest; the tiers between are spread evenly. */
  seedHardest: 1600,
  /** The player's side of every Elo step outside Arena, which uses the player's Arena rating (#418). */
  player: 1200,
  /** K for a challenge with fewer than this many answers... */
  newAnswers: 20,
  newK: 32,
  /** ...then this K below this many answers... */
  settlingAnswers: 100,
  settlingK: 16,
  /** ...then this K. */
  settledK: 8,
  min: 400,
  max: 2400,
} as const;

/** The attacks a full charge can send in Arena (#515): Rush shortens the rival's next fuse, Spike deals their next challenge harder. */
export const ARENA_ATTACKS = ["rush", "spike"] as const;

/** Arena rules (#418): the rated 1v1 mode where players of any pack meet. Hearts and the fuse's step are the solo ones. */
export const ARENA = {
  /** An account's Arena rating in a pack before its first Arena match there. */
  startRating: 1200,
  /** K for an account's first this many Arena matches in a pack... */
  newMatches: 20,
  newK: 32,
  /** ...then this K. */
  settledK: 16,
  /** FIND OPPONENT pairs ratings this far apart at first... */
  windowStart: 100,
  /** ...widening by this much... */
  windowStep: 50,
  /** ...every this long the waiting player has searched. */
  windowStepMs: 5_000,
  /** While searching, the browser asks the server this often to pair it, as the window widens. */
  searchRetryMs: 2_500,
  /** A challenge is dealt within this far of the player's Arena rating... */
  dealBand: 150,
  /** ...or, about one in `missedEvery`, one of their due cards within this far (#598). */
  missedBand: 300,
  missedEvery: 4,
  /** Pairs on an Arena matching board. */
  boardPairs: 3,
  /** An Arena Sentence building challenge uses sentences of this many words. */
  sentenceWords: { min: 3, max: 6 },
  /** How long a challenge's outcome stays on screen before the next is dealt. */
  outcomePauseMs: 1_500,
  /** A late answer still counts this long past the deadline, for the trip to the server. */
  graceMs: 750,
  /** Charge and attacks (#515): every this much charge sends one attack and spends it. */
  chargePerAttack: 3,
  /** A right answer earns 1 charge, and 1 more when its challenge was rated at least this far above the player's Arena rating... */
  hardAbove: 100,
  /** ...or was answered within this share of its fuse. */
  fastShare: 0.5,
  /** A sent attack waits this long in the rival's incoming queue before it lands. */
  queueMs: 5_000,
  /** A Rush leaves the rival's next fuse this share of its length (40% shorter). */
  rushFuse: 0.6,
  /** A Spike deals the rival's next challenge this far above their Arena rating. */
  spikeAbove: { min: 200, max: 300 },
} as const;
