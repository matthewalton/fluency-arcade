# E2E tests on a throwaway local database, with no retries

The E2E tests (#431) play the app the way a player does, on a desktop in Chromium (1280x800) and on a phone in WebKit (390x844), against a production build. Each pull request runs them as two checks, **Browser tests (desktop Chromium)** and **Browser tests (phone WebKit)**. Since #530 (2026-12-06) each browser is split into 2 shards with Playwright's `--shard`, so there are four checks: **Browser tests (desktop Chromium, 1 of 2)**, **(desktop Chromium, 2 of 2)**, **(phone WebKit, 1 of 2)** and **(phone WebKit, 2 of 2)**.

**The test database is a Postgres container behind Neon's local HTTP proxy, made empty and migrated for each run, and thrown away after it.** The app talks to Neon through its HTTP driver, which only speaks Neon's HTTP protocol, so a plain Postgres needs the proxy in front of it (`ghcr.io/timowilhelm/local-neon-http-proxy`, pinned by digest, as it only publishes a moving tag). `e2e/compose.yml` starts both; `pnpm test:e2e` (`scripts/testE2e.mts`) starts them, applies `drizzle/` through the proxy with drizzle's migrator, runs Playwright, and removes them with their data, even when a test fails. CI runs the same command, so a run on a laptop with Docker and a run on a pull request match. The app reaches the proxy only when `DATABASE_URL` is the test database's host (`db.localtest.me`, which public DNS resolves to the local machine): `src/server/localProxy.ts` points the driver's endpoint at it then, and every other URL keeps Neon's. Nothing in the job talks to Neon's cloud, and it is never a copy of prod. Versus stays local too: the tests never reach Ably, since every client id that connects counts against the account's monthly active users, which real players need. The app's local realtime stand-in serves Versus instead (ADR 0022), and CI has no Ably key.

**No retries, and a flaky test is fixed or removed.** Playwright's retries are 0 and `forbidOnly` is on in CI. A test that fails now and then is fixed or removed in the same or the next PR, never re-run until green. Tests wait on real page states (roles, text, URLs), never on fixed delays; a fuse or the race clock is run down with Playwright's clock instead of waited for. Right answers are looked up in the pack's data in the repo, and the browser's speech is faked with one voice, so every run plays the same way on every browser.

**Signed-in tests seed their own test player (#454).** The `signedIn` fixture makes a fresh account and session straight in the test database for each test, one per test so no test sees another's progress, and gives the browser the session's cookie, signed with `BETTER_AUTH_SECRET` the way Better Auth signs it (its own `makeSignature` and cookie name). A test that needs word history seeds it too (`e2e/fixtures/history.ts`). No provider is reached and the app has no sign-in path for tests; the provider buttons are only checked as listed in the sign-in dialog.

**Sharding comes when a project's run passes about 10 minutes.** Until then each project is one job.

## Considered options

- **A Neon branch per run** (as the Migration test makes, ADR 0014). Rejected: it needs the Neon API key, so it would not run for pull requests from forks, costs branch time, and starts from prod's data instead of empty.
- **Plain Postgres with a different driver in tests.** Rejected: the tests would no longer run the driver the app runs.
- **Mocking the database or the server.** Rejected: E2E tests are there to catch what mocks hide.
- **Firefox.** Left out for now: few players use it, and it would double the run time.
- **Retries in CI.** Rejected: they turn a real intermittent bug into a green check.
