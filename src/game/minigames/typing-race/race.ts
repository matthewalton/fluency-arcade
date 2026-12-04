/**
 * Typing race's rules as a pure reducer (ADR 0002): the player types the
 * dealt text word by word against one clock. Timed actions carry `at`; the
 * controller deals text and runs the clock. Relative imports keep it
 * loadable by `node --test`.
 */
import { RACE, RULES } from "../../../config/game.ts";
import type { Phase } from "../../types.ts";
import type { RacePiece } from "./raceText.ts";
import { isRightWord, splitTyped } from "./raceWord.ts";

/** A run has no rounds to resolve: the ready screen, the countdown, typing, then game over. */
export type RacePhase = Exclude<Phase, "resolving">;

/** One word of the text, and the index of the piece it belongs to. */
export interface RaceWord {
  text: string;
  piece: number;
}

/** A finished word: what was typed, whether it was right, and from its first key to its Space. */
export interface DoneWord {
  typed: string;
  right: boolean;
  startedAt: number;
  endedAt: number;
}

export interface RaceState {
  phase: RacePhase;
  /** The countdown's number; 0 is GO. */
  count: number;
  pieces: RacePiece[];
  /** Every word dealt so far; the current word is `words[done.length]`. */
  words: RaceWord[];
  done: DoneWord[];
  /** The current word as typed, a syllable being composed included. */
  typed: string;
  /** The syllable the keyboard is still composing at the end of `typed`; empty when none. */
  composing: string;
  /** When the current word's first key was typed; null before it. */
  wordStartedAt: number | null;
  /** When typing opened (the clock's start), in ms. */
  startedAt: number;
  /** The account's best WPM; null for a guest and while it loads. */
  best: number | null;
  newBest: boolean;
}

export type RaceAction =
  | { type: "loadBest"; best: number | null }
  | { type: "countdown" }
  | { type: "tick" }
  | { type: "start"; pieces: RacePiece[]; at: number }
  | { type: "deal"; pieces: RacePiece[] }
  | { type: "input"; value: string; composing: string; at: number }
  | { type: "enter"; at: number }
  | { type: "timeUp" };

export function initialRace(): RaceState {
  return {
    phase: "idle",
    count: RULES.countdownFrom,
    pieces: [],
    words: [],
    done: [],
    typed: "",
    composing: "",
    wordStartedAt: null,
    startedAt: 0,
    best: null,
    newBest: false,
  };
}

const wordsOf = (pieces: readonly RacePiece[], from: number): RaceWord[] =>
  pieces.flatMap((p, i) => p.words.map((text) => ({ text, piece: from + i })));

/** The current word finished as typed, timed from its first key. */
function finish(state: RaceState, typed: string, at: number): RaceState {
  const shown = state.words.at(state.done.length);

  if (!shown) {
    return state;
  }

  const done: DoneWord = {
    typed,
    right: isRightWord(shown.text, typed),
    startedAt: state.wordStartedAt ?? at,
    endedAt: at,
  };

  return { ...state, done: [...state.done, done], wordStartedAt: null };
}

const typing = (state: RaceState, at: number) =>
  state.phase === "playing" && at < state.startedAt + RACE.runMs;

function typed(
  state: RaceState,
  value: string,
  composing: string,
  at: number,
): RaceState {
  const { finished, rest } = splitTyped(value, composing);
  let next = state;

  for (const word of finished) {
    next = finish(
      { ...next, wordStartedAt: next.wordStartedAt ?? at },
      word,
      at,
    );
  }

  return {
    ...next,
    typed: rest,
    composing,
    wordStartedAt: rest ? (next.wordStartedAt ?? at) : null,
  };
}

export function raceReducer(state: RaceState, action: RaceAction): RaceState {
  switch (action.type) {
    case "loadBest":
      return { ...state, best: action.best };

    case "countdown":
      if (state.phase !== "idle" && state.phase !== "gameOver") {
        return state;
      }

      return { ...initialRace(), best: state.best, phase: "countdown" };

    case "tick":
      if (state.phase !== "countdown" || state.count === 0) {
        return state;
      }

      return { ...state, count: state.count - 1 };

    case "start":
      if (state.phase !== "countdown") {
        return state;
      }

      return {
        ...state,
        phase: "playing",
        pieces: action.pieces,
        words: wordsOf(action.pieces, 0),
        startedAt: action.at,
      };

    case "deal":
      return {
        ...state,
        pieces: [...state.pieces, ...action.pieces],
        words: [...state.words, ...wordsOf(action.pieces, state.pieces.length)],
      };

    case "input":
      return typing(state, action.at)
        ? typed(state, action.value, action.composing, action.at)
        : state;

    case "enter":
      if (!typing(state, action.at) || state.composing || !state.typed) {
        return state;
      }

      return { ...finish(state, state.typed, action.at), typed: "" };

    case "timeUp": {
      if (state.phase !== "playing") {
        return state;
      }

      const { wpm } = raceScore(state);

      return {
        ...state,
        phase: "gameOver",
        newBest: state.best != null && wpm > state.best,
      };
    }

    default: {
      const unhandled: never = action;

      throw new Error(`Unknown race action ${JSON.stringify(unhandled)}`);
    }
  }
}

/**
 * WPM counts whole words right, not characters / 5, so Korean and Latin
 * packs score alike; it is also the run's score. Accuracy is right words of
 * finished ones, 100% before the first.
 */
export function raceScore(state: RaceState) {
  const finished = state.done.length;
  const right = state.done.filter((d) => d.right).length;

  return {
    right,
    finished,
    wpm: Math.round((right * 60_000) / RACE.runMs),
    accuracy: finished ? Math.round((right / finished) * 100) : 100,
  };
}

/** One round of the run in the round log: a word, or a whole sentence. */
export interface RaceRound {
  itemId: string;
  promptId: string;
  right: boolean;
  given: string;
  /** From the piece's first key to the Space that finished it. */
  answerMs: number;
  /** When it was finished, in ms since typing opened. */
  atMs: number;
}

/**
 * The finished pieces as rounds: a sentence counts once under the item it
 * tests, wrong if any of its words was. A piece the clock cut off is left out.
 */
export function raceRounds(state: RaceState): RaceRound[] {
  return state.pieces.flatMap((piece, i): RaceRound[] => {
    const done = state.done.filter((_, w) => state.words[w].piece === i);
    const first = done.at(0);
    const last = done.at(-1);

    if (!first || !last || done.length < piece.words.length) {
      return [];
    }

    return [
      {
        itemId: piece.itemId,
        promptId: piece.promptId,
        right: done.every((d) => d.right),
        given: done.map((d) => d.typed).join(" "),
        answerMs: last.endedAt - first.startedAt,
        atMs: last.endedAt - state.startedAt,
      },
    ];
  });
}

/** A mistyped word for the review list at game over. */
export interface RaceMiss {
  shown: string;
  typed: string;
  piece: RacePiece;
}

export const raceMisses = (state: RaceState): RaceMiss[] =>
  state.done.flatMap((d, i) => {
    const word = state.words[i];

    return d.right
      ? []
      : [{ shown: word.text, typed: d.typed, piece: state.pieces[word.piece] }];
  });
