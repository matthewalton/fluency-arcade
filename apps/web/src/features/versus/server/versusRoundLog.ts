/**
 * What a versus room adds to each seat's word history (#425, ADR 0008):
 * each write that lands on a round (an answer, a pair, finished words, the
 * deadline) as the round log rows it means for each seat. The database
 * lands each write once, so each row is made once. No database here;
 * relative imports keep it loadable by `node --test`.
 */
import { HISTORY_LIMITS } from "@fluency-arcade/core/config/game";
import type { Seat } from "@fluency-arcade/core/features/versus/versus";
import { pairTiles } from "@fluency-arcade/core/features/versus/versusPairs";
import { promptKindFor } from "@fluency-arcade/core/game/minigames/shared/ids";
import type { RacePiece } from "@fluency-arcade/core/game/minigames/typing-race/raceText";
import { isRightWord } from "@fluency-arcade/core/game/minigames/typing-race/raceWord";
import type {
  PromptKind,
  Reason,
  Round,
} from "@fluency-arcade/core/game/types";

import type { RoundRow } from "./versusRules.ts";

/** One round log row for one seat, before it is tied to that seat's account. */
export interface SeatRound {
  seat: Seat;
  itemId: string;
  promptId: string;
  promptKind: PromptKind;
  outcome: Reason;
  /** What the seat gave; null when too slow. */
  given: string | null;
  /** From the fuse's start to when the server received it; null when too slow. */
  answerMs: number | null;
  at: Date;
}

type Asked = Pick<Round, "itemId" | "promptId" | "promptKind">;
type Timed = Pick<RoundRow, "deadline" | "fuseMs">;

const SEATS: readonly Seat[] = ["p1", "p2"];

/** When the round's fuse started: a Listening round's after its lead. */
const fuseStart = (row: Timed) => row.deadline.getTime() - row.fuseMs;

const answered = (
  seat: Seat,
  asked: Asked,
  outcome: Reason,
  given: string,
  row: Timed,
  at: Date,
): SeatRound => ({
  seat,
  ...asked,
  outcome,
  given: given.slice(0, HISTORY_LIMITS.maxGivenLength),
  answerMs: Math.max(0, at.getTime() - fuseStart(row)),
  at,
});

const tooSlow = (seat: Seat, asked: Asked, at: Date): SeatRound => ({
  seat,
  ...asked,
  outcome: "timeout",
  given: null,
  answerMs: null,
  at,
});

/**
 * A one-answer round (every game but Matching pairs and Typing race) after
 * the write `by` landed, with the round as it stood then. A seat's answer
 * records right if it took the round, else wrong, and nothing for the
 * rival: taken first isn't a miss. The deadline records too slow for each
 * seat that never answered a round nobody took.
 */
export function answerLog(
  row: Timed & Pick<RoundRow, "winner" | "p1Given" | "p2Given">,
  asked: Asked,
  by: Seat | "deadline",
  at: Date,
): SeatRound[] {
  const givenOf = (seat: Seat) => (seat === "p1" ? row.p1Given : row.p2Given);

  if (by === "deadline") {
    return row.winner
      ? []
      : SEATS.filter((s) => givenOf(s) == null).map((s) =>
          tooSlow(s, asked, at),
        );
  }

  const given = givenOf(by);

  return given == null
    ? []
    : [
        answered(
          by,
          asked,
          row.winner === by ? "correct" : "wrong",
          given,
          row,
          at,
        ),
      ];
}

/** A pair on a board asks its word as itself, under the kind solo's Matching pairs counts it (it has no direction). */
const pairAsked = (itemId: string): Asked => ({
  itemId,
  promptId: itemId,
  promptKind: promptKindFor("matching-pairs", "toTarget"),
});

/**
 * A pair a seat made on a Matching pairs board, as solo counts it: right for
 * the pair it claimed (`claimed`, its word id), or wrong for the word tile
 * of a wrong pair, given the tile it was paired with. A pair of two meaning
 * tiles names no word, so it records nothing.
 */
export function pairLog(
  round: Pick<Round, "board">,
  rank: (option: string) => string,
  seat: Seat,
  given: string,
  claimed: string | null,
  row: Timed,
  at: Date,
): SeatRound[] {
  const pair = round.board?.pairs.find((p) => p.itemId === claimed);

  if (pair) {
    return [
      answered(
        seat,
        pairAsked(pair.itemId),
        "correct",
        pair.meaning.text,
        row,
        at,
      ),
    ];
  }

  const tiles = pairTiles(round, rank, given);
  const word = tiles.find((t) => t.side === "word");
  const other = tiles.find((t) => t !== word);

  return word && other
    ? [answered(seat, pairAsked(word.itemId), "wrong", other.text, row, at)]
    : [];
}

/** A board whose fuse ran out: too slow for each seat on its first pair nobody claimed, as solo counts it. */
export function boardTimeoutLog(
  round: Pick<Round, "board">,
  row: Pick<RoundRow, "p1Pairs" | "p2Pairs">,
  at: Date,
): SeatRound[] {
  const claimed = [...(row.p1Pairs ?? []), ...(row.p2Pairs ?? [])];
  const lead = round.board?.pairs.find((p) => !claimed.includes(p.itemId));

  return lead ? SEATS.map((s) => tooSlow(s, pairAsked(lead.itemId), at)) : [];
}

/**
 * A seat's Typing race words that landed: each piece of text they finished
 * (its last word among them), as solo counts it, a word or a whole sentence
 * under the item it tests, wrong if any of its words was. `from` is how many
 * words the seat had finished before; `typed` holds them all now. The server
 * doesn't see keys, so a piece is timed from `since`, when the seat's last
 * piece was finished (or the race began).
 */
export function raceLog(
  pieces: readonly Pick<RacePiece, "itemId" | "promptId" | "words">[],
  seat: Seat,
  from: number,
  typed: readonly string[],
  at: Date,
  since: Date,
): SeatRound[] {
  let start = 0;

  return pieces.flatMap((piece) => {
    const first = start;

    start += piece.words.length;

    if (start <= from || start > typed.length) {
      return [];
    }

    const mine = typed.slice(first, start);

    return [
      {
        seat,
        itemId: piece.itemId,
        promptId: piece.promptId,
        promptKind: "typing",
        outcome: piece.words.every((w, i) => isRightWord(w, mine[i] ?? ""))
          ? "correct"
          : "wrong",
        given: mine.join(" ").slice(0, HISTORY_LIMITS.maxGivenLength),
        answerMs: Math.max(0, at.getTime() - since.getTime()),
        at,
      },
    ];
  });
}
