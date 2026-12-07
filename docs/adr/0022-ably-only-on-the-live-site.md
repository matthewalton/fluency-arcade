# Ably only on the live site; everything else uses a local stand-in

Ably's free plan allows 500 monthly active users, and every client id that connects in a month counts as one. A seat's client id is `versus:<code>:<seat>`, so every Versus room counts two. In December 2026 the account reached 670: the browser tests on CI (Ably's key as a repository secret), local runs of them, development and every worker's demo recordings shared the account with real players, each room making two new client ids. Over the cap, Ably restricts the account, which would break live Versus for real players.

**Only the production deployment reaches Ably** (`VERCEL_ENV === "production"`, in `src/server/realtime.ts`). Development, demos, previews and the browser tests use the **local realtime stand-in** instead, whatever `.env.local` holds, so no test, CI job or demo can count against the account. CI has no Ably key at all.

**The stand-in is a few dozen lines inside the app, behind the interface Versus already used**: publish, who is present, and a grant for a browser to listen (`src/server/localRealtime.ts`). It keeps channels, presence and one-use tokens in the server process's memory and streams Ably's own realtime protocol messages (connected, attached, message, presence leave, heartbeat) to the browser as Server-Sent Events from `/api/realtime/<token>`, keeping a dropped client present for 15 seconds as Ably does. The browser's line (`versusChannel.ts`) reads either connection with the same code, so the browser tests still cover the reconnect, presence and snapshot handling real players run. The grant says which connection to open (`{ via: "ably" | "local", token }`), so the browser has no switch of its own. Server-Sent Events can't enter presence from the browser (why ADR 0012 left them), so the stand-in enters it for the browser when the stream opens.

**The mobile app reads the stand-in too** (#577). The grant decides the connection there as in the browser: on the live site the app opens Ably's realtime protocol over React Native's own `WebSocket`, and anywhere else it reads the stand-in's event stream with `expo/fetch`, whose response body streams (React Native has no `EventSource`), parsing the same Server-Sent Events by hand (`apps/mobile/src/features/versus/appLine.ts`). Both feed core's `realtimeLine.ts`, the browser's own line, so a development build, the simulators and demos never reach Ably either. With no live line the app asks the room every two seconds, as the browser does.

**One server process only.** Memory isn't shared between serverless instances, so on a preview, where Vercel may serve the stream and a catch-up from different instances, live updates and presence are unreliable. Previews have no Ably key either way; test Versus locally or in the browser tests.

## Considered options

- **A separate Ably app or key for tests.** Rejected: monthly active users are counted per account, not per key.
- **A local Ably-compatible server or emulator in CI.** Rejected: Ably publishes none, and a third-party one would be a new service to run and trust for less than this needs.
- **A pub/sub server (Redis, a WebSocket server) run beside the app in tests.** Rejected: another dependency and process, when one Node process already serves the tests and development.
- **No live connection in tests, relying on the two-second poll.** Rejected: presence would never be seen, so a rival leaving and matchmaking's presence check would go untested, and tests would run slower than players' games.
- **Choosing by whether `ABLY_API_KEY` is set.** Rejected: `vercel env pull` and every worktree's copied `.env.local` would keep bringing the key back into development.
