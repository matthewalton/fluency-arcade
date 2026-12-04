import * as Sentry from "@sentry/nextjs";

import { EVENTS_PER_PAGE_LOAD, SENTRY_OPTIONS } from "@/config/sentry";
import { eventCap } from "@/lib/eventCap";

const allow = eventCap(EVENTS_PER_PAGE_LOAD);

Sentry.init({
  ...SENTRY_OPTIONS,
  // Noise we can't fix: browser quirks and requests cut off while offline.
  ignoreErrors: [
    "ResizeObserver loop",
    "Failed to fetch",
    "NetworkError when attempting to fetch resource",
    "Load failed",
    "AbortError",
  ],
  // Errors thrown by browser extensions, not by the game.
  denyUrls: [/^(chrome|moz|safari(-web)?)-extension:\/\//],
  beforeSend: (event) => (allow() ? event : null),
});
