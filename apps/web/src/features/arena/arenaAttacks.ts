/**
 * Arena's charge and attacks (#515): plain functions over the match's
 * challenge rows, so the server referees them (ADR 0012) and `node --test`
 * can check them. Nothing about attacks is stored but what landed on each
 * challenge: charge, sent attacks and the incoming queue all follow from the
 * rows and their server times.
 */
import { ARENA, ARENA_ATTACKS } from "@fluency-arcade/core/config/game";
import type { Seat } from "@fluency-arcade/core/features/versus/versus";
import type { Reason } from "@fluency-arcade/core/game/types";

export type AttackKind = (typeof ARENA_ATTACKS)[number];

/** What the attack rules read from one challenge row. */
export interface AttackRound {
  seat: Seat;
  n: number;
  outcome: Reason | null;
  startsAt: Date;
  resolvedAt: Date | null;
  fuseMs: number;
  /** When the fuse runs out: `fuseMs` after it starts, which is after Listening says its word. */
  deadline: Date;
  /** The challenge's rating when it was dealt; null on rows dealt before #515. */
  rating: number | null;
}

/** Charge one right answer earns: 1, and 1 more for a hard challenge or a fast answer (timed from the fuse's start). */
function chargeOf(round: AttackRound, playerRating: number): number {
  const hard =
    round.rating != null && round.rating - playerRating >= ARENA.hardAbove;
  const fast =
    round.resolvedAt != null &&
    round.resolvedAt.getTime() - (round.deadline.getTime() - round.fuseMs) <
      round.fuseMs * ARENA.fastShare;

  return hard || fast ? 2 : 1;
}

/** An attack a player sent: from the right answer that filled their charge, into the rival's incoming queue. */
export interface Attack {
  from: Seat;
  /** The sender's challenge whose right answer sent it. */
  n: number;
  kind: AttackKind;
  /** Server clock, ms since the epoch. */
  sentAt: number;
  landsAt: number;
  /** The rival's challenge whose right answer cancelled it while it waited, and when; null when it wasn't cancelled. */
  cancelledBy: number | null;
  cancelledAt: number | null;
}

/** Where charge and attacks stand: each player's charge, and every attack sent, oldest first. */
export interface AttackState {
  charge: Record<Seat, number>;
  attacks: Attack[];
}

/**
 * Each player's charge and the attacks sent so far. `kindOf` picks the kind
 * of the attack sent by `seat`'s challenge `n` (the server picks it at
 * random, fixed by the match).
 */
export function arenaAttacks(
  rounds: readonly AttackRound[],
  ratings: Record<Seat, number>,
  kindOf: (seat: Seat, n: number) => AttackKind,
): AttackState {
  const charge = { p1: 0, p2: 0 };
  const attacks: Attack[] = [];
  const decided = rounds
    .filter((r) => r.outcome != null)
    .toSorted((a, b) => a.n - b.n);

  for (const r of decided) {
    if (r.outcome !== "correct" || !r.resolvedAt) {
      charge[r.seat] = 0;
      continue;
    }

    charge[r.seat] += chargeOf(r, ratings[r.seat]);

    if (charge[r.seat] >= ARENA.chargePerAttack) {
      charge[r.seat] -= ARENA.chargePerAttack;

      const sentAt = r.resolvedAt.getTime();

      attacks.push({
        from: r.seat,
        n: r.n,
        kind: kindOf(r.seat, r.n),
        sentAt,
        landsAt: sentAt + ARENA.queueMs,
        cancelledBy: null,
        cancelledAt: null,
      });
    }
  }

  const sorted = attacks.toSorted((a, b) => a.sentAt - b.sentAt);

  return { charge, attacks: cancelled(sorted, decided) };
}

/**
 * The attacks with those the rival cancelled marked: each right answer
 * cancels the oldest attack waiting in its player's incoming queue when it
 * was answered (sent before it, landing after it).
 */
function cancelled(
  attacks: readonly Attack[],
  decided: readonly AttackRound[],
): Attack[] {
  const result = attacks.map((a) => ({ ...a }));
  const answers = decided
    .filter((r) => r.outcome === "correct" && r.resolvedAt)
    .map((r) => ({ seat: r.seat, n: r.n, at: r.resolvedAt?.getTime() ?? 0 }))
    .toSorted((a, b) => a.at - b.at);

  for (const answer of answers) {
    const waiting = result.find(
      (a) =>
        a.from !== answer.seat &&
        a.cancelledBy == null &&
        a.sentAt < answer.at &&
        answer.at < a.landsAt,
    );

    if (waiting) {
      waiting.cancelledBy = answer.n;
      waiting.cancelledAt = answer.at;
    }
  }

  return result;
}

/** Whether an attack has landed by `now`: its wait is over and nobody cancelled it. */
const hasLanded = (attack: Attack, now: number): boolean =>
  attack.cancelledBy == null && attack.landsAt <= now;

/**
 * The attacks that land on `seat`'s next challenge: one of each kind landed
 * on them by `now` and not yet applied, so a Rush and a Spike stack and two
 * of one kind apply in turn. `applied` holds what landed on each challenge
 * already dealt to them.
 */
export function nextAttacks(
  state: AttackState,
  seat: Seat,
  applied: readonly (readonly AttackKind[])[],
  now: number,
): AttackKind[] {
  const landed = state.attacks.filter(
    (a) => a.from !== seat && hasLanded(a, now),
  );
  const count = (kinds: readonly AttackKind[], kind: AttackKind) =>
    kinds.filter((k) => k === kind).length;

  return ARENA_ATTACKS.filter(
    (kind) =>
      count(
        landed.map((a) => a.kind),
        kind,
      ) > count(applied.flat(), kind),
  );
}

/** Each player's attacks by `now`: how many they sent, how many of those the rival cancelled, and how many landed. */
export function attackCounts(
  state: AttackState,
  now: number,
): Record<Seat, { sent: number; cancelled: number; landed: number }> {
  const of = (seat: Seat) => {
    const sent = state.attacks.filter((a) => a.from === seat);

    return {
      sent: sent.length,
      cancelled: sent.filter((a) => a.cancelledBy != null).length,
      landed: sent.filter((a) => hasLanded(a, now)).length,
    };
  };

  return { p1: of("p1"), p2: of("p2") };
}
