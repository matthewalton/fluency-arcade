import * as Sentry from "@sentry/nextjs";

import { rateLimit } from "@/lib/rateLimit";

import type { Room } from "./versusRules";

import "server-only";

/**
 * Versus room health reports to Sentry (#400, ADR 0020): Ably, versus
 * record and word history failures as errors, rounds ending late and rooms stuck mid-match as
 * warnings. Each carries `area: versus`, the kind, and the room's minigame
 * and match number; never a player's name. Errors are logged too, as the
 * fallbacks they come from always did.
 */

type VersusError =
  "publish-failed" | "presence-failed" | "record-failed" | "history-failed";
type VersusWarning = "late-round" | "expired-mid-match";

/** Reports of one kind a server instance sends per hour; the rest are dropped. */
const REPORTS_PER_KIND_PER_HOUR = 10;
const allow = rateLimit(REPORTS_PER_KIND_PER_HOUR, 60 * 60_000);

const MESSAGES: Record<VersusWarning, string> = {
  "late-round": "versus round ended late",
  "expired-mid-match": "versus room expired mid-match",
};

const tagsOf = (
  kind: VersusError | VersusWarning,
  room: Pick<Room, "minigame" | "match">,
) => ({
  area: "versus",
  kind,
  minigame: room.minigame,
  match: room.match,
});

export function reportVersusError(
  kind: VersusError,
  error: unknown,
  room: Pick<Room, "minigame" | "match">,
): void {
  console.warn(`versus: ${kind}`, error);

  if (allow(kind, Date.now())) {
    Sentry.captureException(error, { tags: tagsOf(kind, room) });
  }
}

/** A warning of one kind groups as one Sentry issue with a count, not one alert per room. */
export function reportVersusWarning(
  kind: VersusWarning,
  room: Pick<Room, "minigame" | "match">,
  extra: Record<string, number>,
): void {
  if (allow(kind, Date.now())) {
    Sentry.captureMessage(MESSAGES[kind], {
      level: "warning",
      tags: tagsOf(kind, room),
      extra,
      fingerprint: ["versus", kind],
    });
  }
}
