import {
  roomChannel,
  type RoomSnapshot,
  snapshotSeq,
  type VersusRound,
} from "@fluency-arcade/core/features/versus/versus";
import {
  claimedKeys,
  lockoutEndMs,
  seatRound,
} from "@fluency-arcade/core/features/versus/versusPairs";
import { loadPack } from "@fluency-arcade/core/packs/index";

import { matchRowOf } from "@/features/versus/versusRecord";

import { getDb } from "../../../server/db";
import { publish } from "../../../server/realtime";
import { versusMatch } from "../../../server/schema";
import { loadRounds } from "./versusDeal";
import { reportVersusError } from "./versusHealth";
import { racePlayOf } from "./versusRace";
import { recordRated } from "./versusRatings";
import {
  forfeitOf,
  leftOf,
  playedOf,
  rankOf,
  type Room,
  roundFor,
  scoreOf,
  winnerOf,
} from "./versusRules";

import "server-only";

/** What a room tells both browsers (ADR 0012), and the versus record row once a match is won. */

/** The room as both browsers may see it. */
export async function snapshotOf(room: Room, now: Date): Promise<RoomSnapshot> {
  const [rows, pack] = await Promise.all([
    loadRounds(room.id),
    loadPack(room.packId),
  ]);
  const score = scoreOf(rows);
  const rounds: VersusRound[] = rows.map((r) => {
    const rank = rankOf(room, r.n);
    const round = roundFor(pack, room, r);
    const { accepted, reveal, ...prompt } = seatRound(round, rank);
    const race =
      r.minigame === "typing-race"
        ? racePlayOf(pack, r, leftOf(room).length > 0)
        : null;

    return {
      n: r.n,
      round: prompt,
      fuseMs: r.fuseMs,
      startsAt: r.startsAt.getTime(),
      deadline: r.deadline.getTime(),
      // On a board the answer columns hold lockouts, and a race has none: nobody is out of it.
      answered:
        round.board || race
          ? []
          : (["p1", "p2"] as const).filter(
              (s) => (s === "p1" ? r.p1Given : r.p2Given) != null,
            ),
      ...(race && { race }),
      ...(round.board && {
        board: {
          claimed: {
            p1: claimedKeys(rank, r.p1Pairs ?? []),
            p2: claimedKeys(rank, r.p2Pairs ?? []),
          },
          lockedUntil: {
            p1: lockoutEndMs(r.p1Given),
            p2: lockoutEndMs(r.p2Given),
          },
        },
      }),
      result: r.outcome
        ? { winner: r.winner, reason: r.outcome, accepted, reveal }
        : null,
    };
  });
  const rematch = (["p1", "p2"] as const).filter((s) =>
    s === "p1" ? room.p1Rematch : room.p2Rematch,
  );
  const left = leftOf(room);
  const seq = snapshotSeq({
    match: room.match,
    settingsChanges: room.settingsChanges,
    joined: room.p2Token != null,
    rematch: rematch.length,
    left: left.length,
    rounds: rounds.map((r) => ({
      // Claimed tiles count, so every claim reaches both browsers; a wrong pair's lockout is only its own seat's news.
      // So does each word a racer finishes.
      answered:
        r.answered.length +
        (r.board ? r.board.claimed.p1.length + r.board.claimed.p2.length : 0) +
        (r.race
          ? r.race.progress.p1.finished + r.race.progress.p2.finished
          : 0),
      decided: r.result != null,
    })),
  });

  return {
    code: room.code,
    packId: room.packId,
    minigame: room.minigame,
    direction: room.direction,
    difficulty: room.difficulty,
    raceText: room.raceText,
    random: room.randomGames,
    played: playedOf(room, rows.at(0)),
    players: {
      p1: { name: room.p1Name },
      p2: room.p2Token ? { name: room.p2Name } : null,
    },
    rounds,
    hearts: score.hearts,
    winner: winnerOf(room, score),
    draw: score.drawn,
    forfeit: forfeitOf(room, score),
    match: room.match,
    settingsChanges: room.settingsChanges,
    rematch,
    left,
    open: room.openSince != null,
    seq,
    serverNow: now.getTime(),
  };
}

/** Sends the room's snapshot to both browsers. A failed send is reported: browsers also catch up by asking. */
export async function broadcast(snapshot: RoomSnapshot): Promise<void> {
  try {
    await publish(roomChannel(snapshot.code), "room", snapshot);
  } catch (e) {
    reportVersusError("publish-failed", e, snapshot);
  }
}

/**
 * Once the room's current match is won, writes its row in the versus record,
 * and in a room FIND OPPONENT made moves both accounts' Versus ratings with
 * it (`recordRated`). Safe to repeat: the row's key is the room and match, so
 * only the first write lands. A failed write is reported, not thrown, so the room still
 * plays on; the next catch-up for this room tries again.
 */
export async function recordMatch(
  room: Room,
  snapshot: RoomSnapshot,
  now: Date,
): Promise<void> {
  const row = matchRowOf(room, snapshot, now);

  if (!row) {
    return;
  }

  try {
    await (room.matchmade
      ? recordRated(room.packId, row)
      : getDb().insert(versusMatch).values(row).onConflictDoNothing());
  } catch (e) {
    reportVersusError("record-failed", e, room);
  }
}
