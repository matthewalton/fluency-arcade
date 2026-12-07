/**
 * What the Arena screen shows of attacks (#515), by the server's clock:
 * the incoming queue's slots. Plain functions, so `node --test` can check
 * them.
 */
import { ARENA } from "@fluency-arcade/core/config/game";

import type { ArenaAttackView } from "./arena.ts";
import type { AttackKind } from "./arenaAttacks.ts";

/** How long a cancelled attack shows knocked off its slot. */
const KNOCK_SHOW_MS = 600;

/** One attack on the queue bar: the slot of its seconds left (1 lands next), or knocked off it. */
export interface QueueSlot {
  id: string;
  kind: AttackKind;
  seconds: number;
  knocked: boolean;
}

const secondsLeft = (a: ArenaAttackView, at: number) =>
  Math.min(
    ARENA.queueMs / 1000,
    Math.max(1, Math.ceil((a.landsAt - at) / 1000)),
  );

/** The incoming queue at `now`: attacks still waiting, and those just cancelled. */
export function queueSlots(
  incoming: readonly ArenaAttackView[],
  now: number,
): QueueSlot[] {
  return incoming.flatMap((a): QueueSlot[] => {
    if (a.cancelledAt == null) {
      return a.landsAt > now && a.sentAt <= now
        ? [
            {
              id: a.id,
              kind: a.kind,
              seconds: secondsLeft(a, now),
              knocked: false,
            },
          ]
        : [];
    }

    return now - a.cancelledAt < KNOCK_SHOW_MS
      ? [
          {
            id: a.id,
            kind: a.kind,
            seconds: secondsLeft(a, a.cancelledAt),
            knocked: true,
          },
        ]
      : [];
  });
}

/**
 * Whether the queue bar still has something to show after `now`: an attack
 * waiting or knocked off. One sent after `now` counts, so a screen whose
 * clock last ticked before it arrived starts ticking again.
 */
export const queueBusy = (
  incoming: readonly ArenaAttackView[],
  now: number,
): boolean =>
  incoming.some((a) =>
    a.cancelledAt == null
      ? a.landsAt > now
      : now - a.cancelledAt < KNOCK_SHOW_MS,
  );
