import type {
  RacePlay,
  Seat,
} from "@fluency-arcade/core/features/versus/versus";
import {
  appendTyped,
  raceProgress,
  raceWinner,
  raceWordsOf,
} from "@fluency-arcade/core/features/versus/versusRace";
import { loadPack } from "@fluency-arcade/core/packs/index";
import type { LanguagePack } from "@fluency-arcade/core/packs/types";
import { and, eq, isNull, type SQL, sql } from "drizzle-orm";

import { getDb } from "../../../server/db";
import { versusRound } from "../../../server/schema";
import { loadRow, openAt } from "./versusAnswer";
import { logRaceWords } from "./versusHistory";
import { leftOf, type Room, type RoundRow } from "./versusRules";

import "server-only";

/**
 * The referee of a versus Typing race (ADR 0012): each seat's finished
 * words go on its round as they are sent, and the race ends at its
 * deadline. The server judges every word against the dealt text itself.
 */

const typedColumn = (seat: Seat) =>
  seat === "p1" ? versusRound.p1Typed : versusRound.p2Typed;

/** How many finished words a seat's column holds. */
const typedCount = (seat: Seat): SQL<number> =>
  sql`coalesce(cardinality(${typedColumn(seat)}), 0)`;

/**
 * Adds a seat's words finished from word `from` on to the race's round.
 * Lands only while the race runs and only if the seat's words still end at
 * `from`, so a repeated or overtaken send changes nothing. Returns whether
 * anything changed.
 */
export async function addRaceWords(
  room: Room,
  seat: Seat,
  from: number,
  words: readonly string[],
  now: Date,
): Promise<boolean> {
  if (leftOf(room).length > 0) {
    return false;
  }

  const row = await loadRow(room, 1);

  if (row?.minigame !== "typing-race" || row.outcome) {
    return false;
  }

  const pack = await loadPack(room.packId);
  const dealt = raceWordsOf(pack, row.promptId).length;
  const next = appendTyped(
    seat === "p1" ? row.p1Typed : row.p2Typed,
    from,
    words,
    dealt,
  );

  if (!next) {
    return false;
  }

  const changed = await getDb()
    .update(versusRound)
    .set(seat === "p1" ? { p1Typed: next } : { p2Typed: next })
    .where(and(openAt(room, 1, now), sql`${typedCount(seat)} = ${from}`))
    .returning({ n: versusRound.n });

  if (changed.length === 0) {
    return false;
  }

  logRaceWords(room, seat, row, from, next, now);

  return true;
}

/**
 * Ends a race past its deadline: more words right wins, a tie is a draw
 * (no winner). Only if no words landed since the read, so a send that was
 * just in time still counts. Returns whether this call ended it.
 */
export async function endRace(room: Room, row: RoundRow): Promise<boolean> {
  const pack = await loadPack(room.packId);
  const words = raceWordsOf(pack, row.promptId);
  const winner = raceWinner({
    p1: raceProgress(words, row.p1Typed),
    p2: raceProgress(words, row.p2Typed),
  });

  const ended = await getDb()
    .update(versusRound)
    .set({ outcome: "timeout", winner, resolvedAt: row.deadline })
    .where(
      and(
        eq(versusRound.roomId, room.id),
        eq(versusRound.n, row.n),
        isNull(versusRound.outcome),
        sql`${typedCount("p1")} = ${row.p1Typed?.length ?? 0}`,
        sql`${typedCount("p2")} = ${row.p2Typed?.length ?? 0}`,
      ),
    )
    .returning({ n: versusRound.n });

  return ended.length > 0;
}

/**
 * A race round as both browsers see it: each seat's progress, and what each
 * typed once the race is over, decided or ended by a seat leaving (`left`).
 */
export function racePlayOf(
  pack: LanguagePack,
  row: RoundRow,
  left: boolean,
): RacePlay {
  const words = raceWordsOf(pack, row.promptId);

  return {
    progress: {
      p1: raceProgress(words, row.p1Typed),
      p2: raceProgress(words, row.p2Typed),
    },
    typed:
      row.outcome || left
        ? { p1: row.p1Typed ?? [], p2: row.p2Typed ?? [] }
        : null,
  };
}
