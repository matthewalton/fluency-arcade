# Monitoring on Sentry and Vercel, free tiers, account id only

Errors, real players' speed and uptime are watched on free plans only (#354). Data past a free limit is dropped, never paid for.

**Errors: Sentry (free Developer plan, 5,000 errors a month).** The official `@sentry/nextjs` SDK in its standard files: `src/instrumentation-client.ts` for the browser, `sentry.server.config.ts` loaded from `src/instrumentation.ts` for the server, whose `onRequestError` reports server render, route handler and server action errors, `src/app/error.tsx` and `src/app/global-error.tsx` for errors that reach an error page, and `withSentryConfig` in `next.config.ts`. A server `console.error` (a fallback that hides a failure from the player, such as the session read when seating a versus player or the Ably presence check) is captured too, through Sentry's `captureConsoleIntegration`, so no call site has to remember to report. Source maps are made and uploaded only when `SENTRY_AUTH_TOKEN` is set, and deleted after upload, so players never get them. With no `NEXT_PUBLIC_SENTRY_DSN` (local dev, CI, a preview without one) Sentry is off and sends nothing.

**Versus room health (#400).** Versus reports its own problems explicitly, because they need tags: Ably publish and presence failures and versus record write failures as errors (logged with `console.warn`, so they aren't captured twice), a round a poll ends more than 10 seconds late, and a room that expired mid-match (found when `createRoom` clears expired rooms; one fingerprint, so they group as one issue) as warnings, and the browser's Ably connection going suspended or failed, or its channel refused, once per kind per room visit. Each carries `area: versus`, its kind, and the room's minigame and match number. A server instance sends at most ten of each kind an hour (`rateLimit`). No schema change: everything is read from the room and round rows.

**What a report carries.** For a signed-in player, the opaque account id (`Sentry.setUser({ id })`, set from the session in `getCurrentUser`, `currentUserId` and the browser's `ScreenProvider`) and nothing else about them; a guest carries no user. Sentry's data collection is turned off for user info, cookies, headers, request bodies, query strings and stack frame variables (`src/config/sentry.ts`; SDK 11 replaced `sendDefaultPii` with these switches), so no IP address, email, name or typed answer is sent. The Privacy Policy names Sentry and says so.

**Staying in the free plan.** Browser errors we can't fix (extensions, `ResizeObserver loop`, requests cut off while offline) are filtered out, and one page load sends at most ten reports (`eventCap`), so one broken page can't spend the month in an hour. No performance tracing and no session replay: speed comes from Vercel, and replay would record players and use up quota.

**Alerts and uptime: Sentry too**, set up in its dashboard, not in code: an email to Matt for a new kind of error and for a resolved one that comes back, and one uptime monitor on `https://www.fluencyarcade.com/` every five minutes that emails when it fails and when it recovers. One place and one inbox.

**Speed and traffic: Vercel (Hobby).** `@vercel/speed-insights` reports real players' web vitals per page and `@vercel/analytics` counts page views; both are cookieless, so there is still no cookie banner. If Speed Insights nears its free cap, its `sampleRate` is lowered rather than paying.

## Considered options

- **Hand-rolled reporting** (a route handler that logs errors, or a fetch to Sentry's API). Rejected: the SDK handles uncaught errors, rejections, stack traces, source maps and Next's request errors, all tested by Sentry.
- **Report at each swallowed `console.error` by hand** (`Sentry.captureException` next to each). Rejected: one integration covers every one, including those added later.
- **Another uptime service or a GitHub Action.** Rejected: Sentry's free plan includes one uptime monitor, and its alerts go to the same inbox.
- **Tracing and session replay.** Rejected: they spend the free quota and replay records players.
- **Google Analytics 4.** Out of scope: it sets cookies and would need a consent banner.
- **Database load and dashboards** (Neon, Grafana) are deferred (#401); versus room health reports build on this (#400).
