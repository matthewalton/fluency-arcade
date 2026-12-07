import type { LangText, Side } from "@fluency-arcade/core/game/types";
import { loadPack } from "@fluency-arcade/core/packs/index";
import type { LanguagePack } from "@fluency-arcade/core/packs/types";
import { inArray } from "drizzle-orm";

import { otherSeat, type Seat } from "@/features/versus/versus";
import { claimedKeys, seatRound } from "@/features/versus/versusPairs";

import { getDb } from "../../../server/db";
import { user } from "../../../server/schema";
import type {
  ArenaAttackView,
  ArenaMiss,
  ArenaOver,
  ArenaRoundView,
  ArenaView,
} from "../arena";
import type { Attack, AttackState } from "../arenaAttacks";
import { arenaRound } from "../arenaRound";
import { arenaHearts } from "../arenaRules";
import { attackStateOf } from "./arenaCharge";
import {
  arenaRank,
  type ArenaRow,
  type Match,
  seatPlayerOf,
} from "./arenaReferee";

import "server-only";

/** A seat's side as `seat` sees it. */
const sideOf = (seat: Seat, of: Seat): Side => (of === seat ? "you" : "rival");

/** What cost a heart on a challenge: its prompt and answer, or a board's first pair left unclaimed. */
function missOf(
  pack: LanguagePack,
  match: Match,
  row: ArenaRow,
): ArenaMiss | null {
  if (row.outcome == null || row.outcome === "correct") {
    return null;
  }

  const round = arenaRound(pack, row, arenaRank(match.id, row.seat, row.n));
  const pair = round.board?.pairs.find(
    (p) => !(row.pairs ?? []).includes(p.itemId),
  );
  const shown: { prompt: LangText; reveal: LangText } = pair
    ? { prompt: pair.word, reveal: pair.meaning }
    : { prompt: round.prompt, reveal: round.reveal };

  return { ...shown, reason: row.outcome };
}

const attackView = (a: Attack): ArenaAttackView => ({
  id: `${a.from}:${String(a.n)}`,
  kind: a.kind,
  sentAt: a.sentAt,
  landsAt: a.landsAt,
  cancelledAt: a.cancelledAt,
});

function roundView(
  pack: LanguagePack,
  match: Match,
  row: ArenaRow,
  attacks: AttackState,
): ArenaRoundView {
  const rank = arenaRank(match.id, row.seat, row.n);
  const { accepted, reveal, ...prompt } = seatRound(
    arenaRound(pack, row, rank),
    rank,
  );

  return {
    n: row.n,
    minigame: row.minigame,
    round: prompt,
    fuseMs: row.fuseMs,
    startsAt: row.startsAt.getTime(),
    deadline: row.deadline.getTime(),
    claimed: claimedKeys(rank, row.pairs ?? []),
    attacks: row.attacks ?? [],
    sent:
      attacks.attacks.find((a) => a.from === row.seat && a.n === row.n)?.kind ??
      null,
    blocked:
      attacks.attacks.find(
        (a) => a.from !== row.seat && a.cancelledBy === row.n,
      )?.kind ?? null,
    result: row.outcome ? { reason: row.outcome, accepted, reveal } : null,
  };
}

/** The account names of the match's players, by id. */
async function namesOf(match: Match): Promise<Map<string, string>> {
  const ids = [match.p1UserId, match.p2UserId].filter((id) => id != null);
  const rows =
    ids.length > 0
      ? await getDb()
          .select({ id: user.id, name: user.name })
          .from(user)
          .where(inArray(user.id, ids))
      : [];

  return new Map(rows.map((r) => [r.id, r.name.trim()]));
}

/** The match as `seat`'s browser may see it: its own challenges only, the rival's name, pack, rating and hearts. Null while PLAYER 2's seat is empty. */
export async function viewOf(
  match: Match,
  rounds: readonly ArenaRow[],
  seat: Seat,
): Promise<ArenaView | null> {
  const me = seatPlayerOf(match, seat);
  const them = seatPlayerOf(match, otherSeat(seat));

  if (!me || !them) {
    return null;
  }

  const [pack, names] = await Promise.all([
    loadPack(me.packId),
    namesOf(match),
  ]);
  const mine = rounds.filter((r) => r.seat === seat);
  const hearts = arenaHearts(rounds);
  const attacks = attackStateOf(match, rounds);
  const player = (p: typeof me) => ({
    name: (p.userId && names.get(p.userId)) || null,
    packId: p.packId,
    rating: p.rating,
  });
  const after = (s: Seat) =>
    s === "p1" ? match.p1RatingAfter : match.p2RatingAfter;
  const over: ArenaOver | null =
    match.winner && match.reason
      ? {
          winner: sideOf(seat, match.winner),
          reason: match.reason,
          ratingAfter: {
            you: after(seat) ?? me.rating,
            rival: after(otherSeat(seat)) ?? them.rating,
          },
          missed: mine.flatMap((r) => missOf(pack, match, r) ?? []),
        }
      : null;
  const rematch = { p1: match.p1Rematch, p2: match.p2Rematch };

  return {
    id: match.id,
    you: player(me),
    rival: player(them),
    hearts: { you: hearts[seat], rival: hearts[otherSeat(seat)] },
    charge: {
      you: attacks.charge[seat],
      rival: attacks.charge[otherSeat(seat)],
    },
    incoming: attacks.attacks.filter((a) => a.from !== seat).map(attackView),
    sent: attacks.attacks.filter((a) => a.from === seat).map(attackView),
    rounds: mine.map((r) => roundView(pack, match, r, attacks)),
    over,
    rematch: { you: rematch[seat], rival: rematch[otherSeat(seat)] },
    rematchId: match.rematchId,
    serverNow: Date.now(),
  };
}
