/**
 * What a Typing race run leaves behind: its rounds for word history and the
 * mistyped words to review. Plain functions, loadable by `node --test`.
 */
import { HISTORY_LIMITS, RACE } from "../../../config/game.ts";
import type { DuelRecord } from "../../../server/history.ts";
import { raceScore, type RaceState } from "./race.ts";
import type { RacePiece } from "./raceText.ts";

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

/**
 * A finished or abandoned run as word history keeps it (ADR 0008): one duel
 * scored by its WPM, at stage 1, timed by the clock, not by when it is sent.
 */
export function raceRecord(
  id: string,
  packId: string,
  state: RaceState,
  endedAt: number,
): DuelRecord {
  const durationMs = Math.round(
    Math.min(RACE.runMs, Math.max(0, endedAt - state.startedAt)),
  );

  return {
    id,
    packId,
    minigameId: "typing-race",
    direction: null,
    mode: "solo",
    score: raceScore(state).wpm,
    stageReached: 1,
    durationMs,
    rounds: raceRounds(state)
      .slice(0, HISTORY_LIMITS.maxRounds)
      .map((r) => ({
        itemId: r.itemId,
        promptId: r.promptId,
        promptKind: "typing",
        outcome: r.right ? "correct" : "wrong",
        given: r.given.slice(0, HISTORY_LIMITS.maxGivenLength),
        answerMs: Math.round(r.answerMs),
        stage: 1,
        atMs: Math.min(durationMs, Math.round(r.atMs)),
      })),
  };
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
