import type { BrowserOptions } from "@sentry/nextjs";

/** Most error reports one page load sends to Sentry; the rest are dropped. */
export const EVENTS_PER_PAGE_LOAD = 10;

/**
 * What both the browser and the server send to Sentry (ADR 0020). No DSN
 * (local dev, CI, a preview without one) turns Sentry off. No tracing and no
 * replay. Of the player, only the account id set by `Sentry.setUser`: no IP
 * address, cookies, headers, request bodies, query strings or stack
 * variables, so an answer typed into a duel is never sent.
 */
export const SENTRY_OPTIONS = {
  dsn: process.env.NEXT_PUBLIC_SENTRY_DSN,
  dataCollection: {
    userInfo: false,
    cookies: false,
    httpHeaders: false,
    httpBodies: [],
    urlQueryParams: false,
    stackFrameVariables: false,
  },
} satisfies BrowserOptions;

/**
 * A warning Node prints itself ("(node:7) ExperimentalWarning: …", "(node:7)
 * [DEP0040] DeprecationWarning: …"). Node writes it through `console.error`,
 * so the server's console capture would report it as an error; it is about
 * the runtime, not the game, so it is left out.
 */
export const NODE_WARNING = /^\(node:\d+\) (\[\w+\] )?\w*Warning: /;
