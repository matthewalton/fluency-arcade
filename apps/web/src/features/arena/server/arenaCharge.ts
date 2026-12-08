import { ARENA_ATTACKS } from "@fluency-arcade/core/config/game";
import type { Seat } from "@fluency-arcade/core/features/versus/versus";

import { sha256Hex } from "@/features/versus/server/versusRules";

import {
  arenaAttacks,
  type AttackKind,
  type AttackState,
} from "../arenaAttacks";
import type { ArenaRow, Match } from "./arenaReferee";

import "server-only";

/**
 * The kind of the attack `seat`'s challenge `n` sent: random, but fixed by
 * the match's id (which only its players learn), so every read agrees.
 */
const attackKindOf =
  (matchId: string) =>
  (seat: Seat, n: number): AttackKind => {
    const roll = Number.parseInt(
      sha256Hex(`arena-attack:${matchId}:${seat}:${n}`).slice(0, 8),
      16,
    );

    return ARENA_ATTACKS[roll % ARENA_ATTACKS.length] ?? "rush";
  };

/** Each player's charge and every attack sent in the match, from its rows (#515). */
export function attackStateOf(
  match: Match,
  rounds: readonly ArenaRow[],
): AttackState {
  return arenaAttacks(
    rounds,
    // PLAYER 2's rating is set once the seat is taken, before any challenge.
    {
      p1: match.p1RatingBefore,
      p2: match.p2RatingBefore ?? match.p1RatingBefore,
    },
    attackKindOf(match.id),
  );
}
