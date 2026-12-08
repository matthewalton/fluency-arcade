import {
  otherSeat,
  type Seat,
} from "@fluency-arcade/core/features/versus/versus";

import { makerPresence } from "@/features/versus/matchmaking";

import { presentClients, publish } from "../../../server/realtime";
import { arenaChannel, arenaClientId, type ArenaView } from "../arena";
import { endMatch } from "./arenaEnd";
import { reportArenaError } from "./arenaHealth";
import {
  type ArenaRow,
  dealNext,
  expireOverdue,
  loadMatch,
  loadRounds,
  type Match,
  outOfHearts,
  seatPlayerOf,
} from "./arenaReferee";
import { viewOf } from "./arenaView";

import "server-only";

/** Tells both browsers the match changed; each then reads its own view (challenges are private). */
export async function pingMatch(matchId: string): Promise<void> {
  try {
    await publish(arenaChannel(matchId), "match", {});
  } catch (error) {
    // Browsers still catch up on their next read.
    reportArenaError("publish-failed", error);
  }
}

/**
 * Whether the rival has gone: not on the match's channel, once `seat` has
 * played long enough that the rival's browser must have connected. Never
 * when realtime can't say.
 */
async function rivalGone(
  match: Match,
  seat: Seat,
  rounds: readonly ArenaRow[],
  now: Date,
): Promise<boolean> {
  const first = rounds.find((r) => r.seat === seat);

  if (!first) {
    return false;
  }

  let present: Set<string> | null;

  try {
    present = await presentClients(arenaChannel(match.id));
  } catch {
    // Realtime can't say who is there: nobody is taken for gone.
    present = null;
  }

  return (
    makerPresence(
      first.startsAt,
      present,
      arenaClientId(match.id, otherSeat(seat)),
      now,
    ) === "absent"
  );
}

/**
 * Moves the match on as far as `seat`'s request sees it: ends challenges
 * past their deadline (either player's), ends the match when a player is
 * out of hearts or the rival has gone, and deals `seat` its next challenge.
 * Pings both browsers when hearts or the result changed.
 */
async function advance(
  match: Match,
  seat: Seat,
  listens: boolean,
  now: Date,
): Promise<{ match: Match; rounds: ArenaRow[] }> {
  if (match.endedAt || !seatPlayerOf(match, "p2")) {
    return { match, rounds: await loadRounds(match.id) };
  }

  const expired = (await expireOverdue(match, now)) > 0;
  let rounds = await loadRounds(match.id);
  const out = outOfHearts(rounds);
  const gone = !out && (await rivalGone(match, seat, rounds, now));
  let ended = false;

  if (out || gone) {
    ended = await endMatch(
      match,
      rounds,
      out
        ? { loser: out, reason: "hearts" }
        : { loser: otherSeat(seat), reason: "left" },
      now,
    );
  } else if (await dealNext(match, seat, rounds, listens, now)) {
    rounds = await loadRounds(match.id);
  }

  if (expired || ended) {
    await pingMatch(match.id);
  }

  return {
    match: ended ? ((await loadMatch(match.id)) ?? match) : match,
    rounds,
  };
}

/** `seat`'s view after moving the match on. */
export async function advancedView(
  match: Match,
  seat: Seat,
  listens: boolean,
  now: Date,
): Promise<ArenaView | null> {
  const moved = await advance(match, seat, listens, now);

  return viewOf(moved.match, moved.rounds, seat);
}
