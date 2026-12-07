import * as Sentry from "@sentry/nextjs";

import "server-only";

/** What went wrong on the Arena referee's side, for Sentry's tags. */
type ArenaError = "end-failed" | "history-failed" | "publish-failed";

/** Reports an Arena referee error (never a player's name): the match itself carries on. */
export function reportArenaError(kind: ArenaError, error: unknown): void {
  console.warn(`arena: ${kind}`, error);
  Sentry.captureException(error, { tags: { area: "arena", kind } });
}
