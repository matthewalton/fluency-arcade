# Fluency Arcade

Fluency Arcade (the repo is still called word-duel) is a small pixel-art word duel for vocabulary practice. Everything works as a guest; signing in (OAuth) keeps best scores in an account. See ADR 0006.

```bash
pnpm install  # also installs the git hooks (.husky/): format and lint-fix on commit, quick checks on push
pnpm dev      # http://localhost:3000
```

The repo is a pnpm workspace (ADR 0025): the web app is `apps/web` (Next.js), and `packages/core` (`@fluency-arcade/core`) holds the game rules, packs and interface text the mobile app will share. Run commands from the repo root: its scripts run in every workspace (`pnpm lint`, `pnpm typecheck`, `pnpm test`) or pass on to the one that owns them (`pnpm dev`, `pnpm build`, `pnpm db:migrate`, `pnpm check:packs`). On Vercel the project's Root Directory is `apps/web`.

CI (`.github/workflows/checks.yml`) runs on every pull request and push to `main`, on the Node version in `.nvmrc`, as parallel checks named for what they check: **Formatting and lint** (Prettier, ESLint, Stylelint), **Types** (`pnpm typecheck`), **Unused code** (knip), **Unit tests** (`pnpm test`), **Pack content** (pack check) and **Production build** (`pnpm build`).

**Mobile app builds** (`.github/workflows/mobile-builds.yml`) build the mobile app natively, unsigned, on pull requests that touch `apps/mobile/`, `packages/core/`, `pnpm-lock.yaml` or the workflow itself, as two checks: **iPhone app build** (macOS: `expo prebuild --platform ios`, `pod install` with the pods cached between runs, then a Debug build of the arm64 simulator slice only with `xcodebuild`) and **Android app build** (Ubuntu: `expo prebuild --platform android`, then `./gradlew assembleDebug`). The native folders are generated during the run and never committed. These checks aren't required, so web-only pull requests don't wait on them.

**Browser tests** (`.github/workflows/browser-tests.yml`) run the E2E tests in `apps/web/e2e/` on every pull request as four checks, each browser split into two shards with Playwright's `--shard`: **Browser tests (desktop Chromium, 1 of 2)**, **Browser tests (desktop Chromium, 2 of 2)**, **Browser tests (phone WebKit, 1 of 2)** and **Browser tests (phone WebKit, 2 of 2)**: Playwright plays a production build as a guest or a signed-in player would, against a throwaway Postgres behind Neon's local HTTP proxy, empty and migrated for each run (ADR 0021). They never use real Ably: Versus runs on the app's local realtime stand-in, since every client id that reaches Ably counts against the monthly active users real players need (ADR 0022). Run them locally with Docker running:

```bash
pnpm test:e2e                                       # both projects
pnpm test:e2e --project=desktop e2e/gauntlet.spec.ts # Playwright's arguments pass through
```

It starts the database (`e2e/compose.yml`), migrates it, builds and serves the app on port 3387 (or reuses a server already there), runs the tests and removes the database again. Shared helpers live in `e2e/fixtures/`; a test signed in uses the `signedIn` fixture (`e2e/fixtures/signedIn.ts`); traces of failed tests are in `test-results/`.

Rename the game in `packages/core/src/config/game.ts` (`GAME_NAME`).

Without an `apps/web/.env.local` the game runs as guest-only; SIGN IN shows but can't complete. To work on accounts, see [Accounts](#accounts).

## Layout

Paths starting `src/`, `e2e/`, `scripts/` or `drizzle/` are the web app's, under `apps/web/`; the shared package's are written in full, and so are the mobile app's (`apps/mobile/…`).

| Path | What lives there |
| --- | --- |
| `packages/core/src/config/game.ts` | Game name, default pack id, duel rules (hearts, fuse, scoring) |
| `packages/core/src/i18n/en.ts` | All interface text: the English messages file (the only interface language for now), loaded by `src/i18n/request.ts`, which sits with the rest of the next-intl setup in `src/i18n/`, and read through `useTranslations()` or `getTranslations()` |
| `packages/core/src/packs/<id>/` | A language pack: `meta.json`, `words.json`, `grammar.json`, `gaps.json`, `feedback.json`, `matching.json`, and `content.ts`, which the registry imports for the pack's words, gaps and grammar points |
| `packages/core/src/packs/schema.ts` | Pack schemas (zod); `packages/core/src/packs/types.ts` infers the types from them |
| `packages/core/src/packs/index.ts` | Pack registry (the only way game code reads pack content) and font loading |
| `packages/core/scripts/` | `pnpm check:packs` validates every pack; `pnpm packs:ids` gives new entries an id |
| `packages/core/src/game/` | The rules every mode and both apps share: the duel reducer, the round types (`types.ts`) and each minigame's rounds (`minigames/<minigame>/*Rounds.ts`), with their tests |
| `packages/core/src/features/<area>/` | An area's plain rules that both apps and the server read: the daily challenge's set, UTC day and streak (`daily/daily.ts`), what a duel sends to word history (`duel/`), game over's tip (`coach/`) and the Gauntlet's rounds (`gauntlet/`), with their tests |
| `apps/mobile/` | The mobile app (Expo, Expo Router): its screens in `src/app/`, an area's parts in `src/features/<area>/` (`language`, `hub`, `single-player`, `duel`, `gauntlet`, `daily`, `account`, `coach`, `settings`, `sound`), each minigame's controls or play area in `src/game/minigames/<minigame>/` (listed in `mobileMinigames.ts`), the solo duel's controller `src/game/useSoloDuel.ts` on the round clock it shares with the Gauntlet's (`useRoundClock.ts`), and `src/theme/theme.ts`, the colours, fonts and sizes copied from the web app's `globals.css`. See [Mobile app](#mobile-app) |
| `src/features/<area>/` | One folder per area of the game (`hub`, `single-player`, `duel`, `versus`, `gauntlet`, `daily`, `study`, `wordbook`, `anki`, `coach`, `leaderboard`, `learn`, `legal`, `account`, `language`, `settings`, `sound`, `arena`): its components, CSS modules, hooks, logic and tests together (ADR 0019) |
| `src/features/<area>/server/` | That area's server actions and queries; `server/data/` holds its reads made with each page in its Suspense hole (ADR 0018) |
| `src/features/account/progress.ts` | Best scores, for accounts only: a guest has none |
| `src/features/account/useAccount.ts` | The account the page read on the server; sign in, link, sign out and delete |
| `packages/core/src/game/duel.ts` | Pure duel reducer shared by every minigame |
| `src/game/useDuel.ts` | Solo controller: fuse timer, CPU rival, best scores |
| `src/game/` | The web side of the duel engine: the controllers and clocks (`useDuel.ts`), and the minigame module types (`types.ts`); mode-specific logic lives in its feature |
| `src/game/minigames/` | The registry (`index.ts`), one folder per minigame (module, controls, hooks, CSS; its rounds are in core), and `shared/` for parts several minigames use |
| `src/components/` | Site-wide parts only: menu screen, top bar, page skeletons, fallbacks, how-to panel, `LangSpan`; `icons/` holds the icons |
| `src/components/ui/` | Shared controls: Button, Choice button, Text input, Dialog, Menu, Toggle group, Tabs, Panel, and the pixel heart (Radix behaviour, our pixel styles; ADR 0013) |
| `src/lib/` | Generic helpers and hooks only: dates, keys, swipe, paging, stored settings |
| `packages/core/src/lib/` | The generic helpers the rules use: answer matching (`matching.ts`), random, script |
| `src/server/` | Server infrastructure only: Drizzle schema, database, Better Auth, session, realtime (Ably and its local stand-in), word history (`reads.ts`: the few reads made after the player acts) |
| `src/server/data/` | Reads several areas share, made with each page in its Suspense hole: the current user, best scores, the screen's account data (ADR 0018) |
| `drizzle/` | Generated SQL migrations |

## Pack content

A pack's content is **items** (what the player learns) and **prompts** (one way of asking about an item); see ADR 0007. Every entry has an envelope (`id`, `kind`, and `tests` on prompts) and a payload for its kind, one entry per line:

| File | Kind | Payload |
| --- | --- | --- |
| `words.json` | item, `word` | `target` (a word with more than one meaning gets context, `bat (animal)`, which players needn't type), optional `targetAlt`, `base` (accepted answers, main one first; a vague meaning gets a clarifier, `to lose (an item)`, which players needn't type), `tier` (1 easiest to 3; ADR 0009) |
| `grammar.json` | item, `grammar` | `target` (e.g. `을/를`), `base` (short description), `tier` (1 easiest to 3, set by hand; ADR 0009) |
| `gaps.json` | prompt, `gap` | `tests` (an item id), `sentence` with one `___`, `translation`, `answer`, `options` |

A Word Strike round asks a word item directly; a gap tests the one item named by `tests`.

- **Adjectives** show the masculine singular (`target`). In packs whose adjectives agree, the feminine singular goes in `targetAlt` when it is spelt differently, so it counts as right too, and on the list in `packages/core/src/packs/feminineAdjectives.test.mts`; plurals stay out. Gap sentences test agreement on purpose.
- **Ids are forever.** Word history points at item ids, so never change or reuse one, even to fix a typo in the word. Homographs get one entry and id per meaning (`눈.eye`, `눈.snow`).
- **Retire, don't delete.** Set `"retired": true` on an entry to stop asking it; prompts that test a retired item stop too.
- **Adding entries:** write them without `id`/`kind`, run `pnpm packs:ids` (it only fills in missing ids), add `tests` to new gaps, then run `pnpm check:packs`.

`pnpm check:packs` validates every pack against `packages/core/src/packs/schema.ts`: no unknown fields, ids unique across the pack, every `tests` pointing to an item, the answer among the options, exactly one `___` per sentence, and a flag whose rectangles lie on its grid.

### Word notes

A pack may have `notes.json`: a list of `{ "itemId": "<word item id>", "note": "<text>" }`, one entry per line. When Stik names a word the player keeps missing (the hub's missed-words tip, and the game over and daily result tips that name a word), its note follows as a second sentence in the same bubble. Notes are optional, on word items only; a pack that adds the file also adds its loader in `src/server/data/notes.ts` (notes load on the server with the tip, never in the pack shell). `pnpm check:packs` checks every `itemId` is a word item in the pack, no item has two notes, each note is 1 to 90 characters and no note has a `{` placeholder; `pnpm test` checks the loader is there.

- A note must help the player **recall the meaning** or **tell the word apart** from one it is confused with. No note is better than a filler note ("This is a common word").
- Kinds of note, in order of usefulness:
  1. **Same spelling, other meaning** (a homograph in the pack): "Not 눈 (eye): this 눈 is snow."
  2. **Confusable pair** (a word in the pack that looks, sounds or means nearly the same): "이기다 is to win; to lose is 지다."
  3. **Build-up hook** (the parts the word is made of, when real): "학교: 학 (learning, as in 학생) + 교 (school)."
  4. **False friend** (looks like an English word with another meaning): "Actuellement means currently, not actually."
  5. **Usage**: when the word is used, if that is what trips players up: "Used for cooked rice and for a meal, not raw rice (쌀)."
- At most 90 characters, in plain words of the pack's base language (English in the packs learned from English), one or two short clauses. Target-language words are written in the pack's script, as the pack shows them. Every form or meaning quoted must be correct; the reviewer checks each one.
- Never contradict the item's accepted answers (`base`), and never give away a different item's answer as this item's meaning.

## Adding a language pack

1. Copy `packages/core/src/packs/ko-en/` to a new folder named after the pack id and replace the data (see Pack content). `content.ts` is copied as it is.
2. Every pack's words font is Jua, declared once with `next/font` (`src/fonts/words.ts`, ADR 0003); interface text stays in the pixel font. Letters Jua lacks (accents, ¿ ¡, typographic quotes) are drawn by the self-hosted fill font, Nunito ExtraBold (`src/fonts/fill.ts`). If the pack's script has characters neither font draws (kana, kanji, Chinese characters), list system fonts for them in `meta.json` → `fonts.system`, by name, tried in turn (copy them from `ja-en` or `zh-en`).
3. Set `dir`, `wordBreak` and `nativeName` per language in `meta.json`, and for the target language `voices`: the device voices that speak it well, best first, each with its gender: Apple's, Windows' (Edge Natural and older) and Google's. A device voice matches when its name contains the listed name. Listening says each word with the best female or the best male one, at random, skips Apple's novelty voices such as Eddy, and takes another voice of the language when none of these is installed.
4. Draw its flag in `meta.json` → `flag`: the flag of the language's best-known country as pixel art on a 24 × 16 grid, one entry per colour (`fill`, `#RRGGBB`) with its rectangles as `[x, y, width, height]`, drawn in order (copy a pack's and change it). The language step shows it on the language's tile.
5. Register it in `packages/core/src/packs/index.ts`. The language step and the language pages (`/learn/<language>`) list it by itself unless it is `hidden`, and a minigame's card shows only if the pack has content for it. English is the only base language for now: a pack learned from another language stays `hidden` (ADR 0023).
6. Run `pnpm check:packs`.

## Adding a minigame

Write a module that implements `Minigame` (`src/game/types.ts`): its rounds file, in `packages/core/src/game/minigames/<minigame>/`, builds `Round`s from the pack (reading entries through the registry, skipping retired ones via `askableWords`/`askableGaps`, and setting each round's `itemId`, `promptId`, `promptKind` and `tier`; set `usesDifficulty` if it draws by `opts.difficulty`) and the module, in the web app, renders its own controls, its card `Preview` (shown in the Single player area) and its three `HowTo` steps. Hearts, scoring, fuse, banners and effects come from the shared duel. Put its files in their own folder, `src/game/minigames/<minigame>/` (kebab-case), and parts several minigames use in `src/game/minigames/shared/`. Then add it to `src/game/minigames/index.ts`, and give it a label in `modes` and a description and steps in `minigameInfo` in each interface text set (`packages/core/src/i18n/en.ts`, ...).

## Accounts

Postgres (Neon, through the Vercel Marketplace) with Drizzle, and Better Auth for OAuth sign-in with Google, GitHub, Discord and Apple, and for email and password. Decisions are in ADR 0006.

**Databases**: prod is the main branch of the Neon project; local development and every agent use its `dev` branch, one shared by all worktrees. `.env.local` holds dev values only, and prod values live only in Vercel's Production environment. On dev you, and agents, may run migrations and write test data, accounts included. `pnpm db:reset:dev` prints how to reset dev from prod (Neon's "Reset from parent"), which replaces its schema and data with prod's. `pnpm db:demo-account` makes Demo Player, a fake account with word history for demos, on dev only (`docs/agents/orca-bot.md`, Demo recording).

**Local setup**

1. Copy `.env.example` to `.env.local`; each value's comment says where its dev value comes from. `vercel link` to the Word Duel project and `vercel env pull .env.local` fills most of them from the Development environment (`BETTER_AUTH_URL=http://localhost:3000`, the dev GitHub app), but the Neon integration gives it prod's database: replace `DATABASE_URL` and `DATABASE_URL_UNPOOLED` with the `dev` branch's connection strings and delete the `PG*` and `POSTGRES_*` lines. Put local-only overrides in `.env.development.local`, which the pull doesn't touch.
2. Without Vercel access, fill `.env.local` by hand: a Postgres `DATABASE_URL`, `BETTER_AUTH_SECRET` (`openssl rand -base64 32`), `BETTER_AUTH_URL=http://localhost:3000`, and a client id and secret for each provider. A provider without both is left out. Versus needs no key locally: only the production deployment reaches Ably (`ABLY_API_KEY`, in Vercel's Production environment only), and development, demos, previews and the browser tests use the local realtime stand-in (ADR 0022). `OPERATOR_NAME` and `OPERATOR_EMAIL` name the operator on the Privacy Policy and Terms of Service; without them local builds and previews show placeholders, and a production build fails.
3. `pnpm db:migrate` to create the tables. It names the host it migrates: check that it's the dev branch.

In Vercel, `BETTER_AUTH_URL`, `BETTER_AUTH_SECRET` and the GitHub id and secret have different values for Production and Development. Google and Discord use one app for both. `OPERATOR_NAME` and `OPERATOR_EMAIL` must be set for Production; they're read at build time, so a change needs a redeploy.

**OAuth apps**: each provider needs the callback `<BETTER_AUTH_URL>/api/auth/callback/<google|github|discord|apple>`, once for `http://localhost:3000` and once for production. GitHub allows one callback per app, so make a dev app and a production app. Apple accepts only HTTPS return URLs, so it is set up for production only; without its keys the Apple button doesn't show.

**Sign in with Apple** (needs the Apple Developer Program, $99 a year):

1. At [developer.apple.com/account](https://developer.apple.com/account) → Certificates, Identifiers & Profiles → Identifiers, add an **App ID** (type App, any description, bundle id `com.fluencyarcade.app`, the mobile app's, so the store release can use it too) with **Sign in with Apple** ticked. Note the **Team ID** shown at the top right of the page.
2. Add a **Services ID** (Identifiers → + → Services IDs), for example `com.fluencyarcade.web`: this is `APPLE_CLIENT_ID`. Tick **Sign in with Apple** → Configure: primary App ID the one from step 1, domain `www.fluencyarcade.com`, return URL `https://www.fluencyarcade.com/api/auth/callback/apple`.
3. Keys → +, name it, tick **Sign in with Apple** → Configure → the App ID from step 1, register, and download the `.p8` file (only once). Note its **Key ID**.
4. Make the client secret, a JWT signed with the key that Apple accepts for at most 6 months:

   ```sh
   TEAM_ID=… KEY_ID=… CLIENT_ID=com.fluencyarcade.web KEY_FILE=AuthKey_….p8 node -e '
   const { createPrivateKey, sign } = require("node:crypto");
   const e = process.env, now = Math.floor(Date.now() / 1000);
   const b64 = (o) => Buffer.from(JSON.stringify(o)).toString("base64url");
   const data = b64({ alg: "ES256", kid: e.KEY_ID }) + "." + b64({ iss: e.TEAM_ID, iat: now, exp: now + 180 * 86400, aud: "https://appleid.apple.com", sub: e.CLIENT_ID });
   const key = createPrivateKey(require("node:fs").readFileSync(e.KEY_FILE));
   console.log(data + "." + sign("sha256", Buffer.from(data), { key, dsaEncoding: "ieee-p1363" }).toString("base64url"));'
   ```

5. In Vercel's Production environment, set `APPLE_CLIENT_ID` to the Services ID and `APPLE_CLIENT_SECRET` to the printed JWT, then redeploy. Repeat step 4 and 5 before the 6 months run out, or Apple sign-in stops working; keep the `.p8` file somewhere safe for that.

**Email and password**: the confirm and reset emails go out through [Resend](https://resend.com) from `hello@fluencyarcade.com`. Without `RESEND_API_KEY` (local, CI, demos and previews) the server logs each email's link instead (`Email not sent (no RESEND_API_KEY): …` in the server's output): open that link to confirm an email or reset a password. The production deployment never logs links: without the key, sign-up and FORGOT PASSWORD? say they didn't work. To send real email in production:

1. Make a Resend account (the free tier sends 3,000 emails a month, 100 a day) and add the domain `fluencyarcade.com`. Add the DNS records it gives at 123reg; they don't touch the existing hello@ forwarding.
2. Once Resend shows the domain verified, make an API key with sending access and set it as `RESEND_API_KEY` in Vercel's Production environment, then redeploy.

**Schema changes** (ADR 0014): edit `src/server/schema.ts`, run `pnpm db:generate` and commit the new file in `drizzle/`, then `pnpm db:migrate` to apply it to dev. Never edit a migration that is already on `main`; add a new one.

- On the PR, the Migration test makes a throwaway Neon branch from prod, migrates it twice (the second run must find nothing), checks that `schema.ts` and `drizzle/` agree, runs the tests against it and deletes it, even on failure. A PR that touches neither passes in seconds. It needs the `NEON_API_KEY` secret and the `NEON_PROJECT_ID` variable in the repo's Actions settings.
- On merge, the Vercel production build applies the pending migrations before `next build`, holding an advisory lock. A failing migration fails the deploy, and the previous deployment keeps serving. Every other build prints that it skips.
- Migrations must work with the code that is live now: new tables, and new columns that are nullable or have a default. A destructive change takes two PRs: first stop using the column or table, then drop it once that is deployed (`docs/standards.md` §7).
- Escape hatch, Matt only: `pnpm db:migrate:prod` asks for prod's direct connection string (Neon console → Word Duel → Connect → branch main, pooling off; it isn't shown or saved), shows the host and migrates once you type yes. It needs no Vercel CLI.

Better Auth's four tables (user, session, account, verification) must keep its field names.

Server actions (in `src/server/` and each feature's `server/` folder) check the session themselves; never trust a user id sent from the browser.

## Mobile app

`apps/mobile` is the Expo app for iPhone and Android (ADR 0025): solo play of Word Strike, Gap Guard, Multiple choice, Sentence building, Matching pairs, Typing race and Listening, and Gauntlet runs with their leaderboards, from a Single player area behind the Single player doors page, and Wordbies runs from its WORDBIES door, with the web's sound effects and sound button, the daily challenge from the hub's DAILY card, the Wordbook from its WORDBOOK card, and Versus from the hub's MULTIPLAYER card: FIND OPPONENT, create a room or join one by its code, play every Versus game, SHARE the code and the room's web link, REMATCH and the VERSUS RECORD, in the same rooms as the web, all signed in to the player's account (the app has no guests: it opens on sign-in until a session is stored); with every rule, pack and message from `packages/core`. It needs Xcode (for the iOS Simulator) or Android Studio (for the emulator); there is no EAS build and it isn't in the stores.

```sh
pnpm install
cd apps/mobile
pnpm ios       # expo run:ios: builds the app, installs it in the iOS Simulator and starts Metro
pnpm android   # expo run:android: the same for a running Android emulator or device
pnpm start     # Metro only, once the app is installed
```

### Install on your iPhone

A free Apple ID is enough: no paid developer account, EAS or TestFlight. The install is a Release build, so it runs without Metro and plays against the live site (`apps/mobile/.env.production`).

The first time, with a cable:

1. In Xcode, open **Settings → Accounts** and sign in with your Apple ID.
2. Plug the iPhone into the Mac, unlock it and tap **Trust** when it asks about this computer.
3. On the iPhone, turn on **Settings → Privacy & Security → Developer Mode** and restart when it asks (the switch shows up once Xcode has seen the phone).
4. Run `pnpm --filter @fluency-arcade/mobile ios --device --configuration Release` from the repo root and pick your iPhone. The first run makes `apps/mobile/ios`.
5. If the build stops on signing, open `apps/mobile/ios/FluencyArcade.xcworkspace`, select the **FluencyArcade** target, and under **Signing & Capabilities** pick your **(Personal Team)**. If Xcode says the bundle identifier is taken, set `ios.bundleIdentifier` in `app.json` to one of your own (for example `com.yourname.fluencyarcade`), but don't commit it. Then run step 4 again.
6. The first launch is blocked until you trust yourself: on the iPhone, open **Settings → General → VPN & Device Management**, tap your Apple ID under Developer App and tap **Trust**.

Later installs over Wi-Fi:

1. With the phone plugged in once, open Xcode's **Window → Devices and Simulators**, select the iPhone and tick **Connect via network**.
2. From then on, with the phone unlocked on the same Wi-Fi as the Mac, step 4 installs without the cable.

An app signed by a free Apple ID stops opening after 7 days. Run step 4 again to install it for another 7 days; your games and sign-in stay.

**Sound and speech.** The sound effects are WAV files in `apps/mobile/assets/sounds/`, rendered from core's note table (ADR 0016). After changing the table, run `pnpm --filter @fluency-arcade/mobile sounds` and commit the files; `pnpm test` fails while a sound has no file or a stale one. Listening says its word with `expo-speech`, the device's own Apple or Google voices, picked by core's voice rules (`packages/core/src/features/sound/voices.ts`); its card shows only when a voice speaks the language.

The first run makes the native projects in `apps/mobile/ios` and `apps/mobile/android` (not committed; configure them in `app.json`, never by hand). Add a package with `pnpm exec expo install <package>`, which picks the version the Expo SDK needs. The app's checks (`lint`, `typecheck`, `test`, knip, formatting) run with the root ones; native builds don't run on CI yet (#507).

**Signing in and saving.** The app signs in through Better Auth's Expo plugin (ADR 0006): the provider's page opens in the system browser sheet and returns to the app's `fluencyarcade://` scheme, and the session's cookie is kept in the device's secure store. The app can't call server actions, so it uses API routes in `apps/web/src/app/api`, each a thin wrapper around the function the web's server action calls:

| Route | What it does | Server action it matches |
| --- | --- | --- |
| `POST /api/duels` | Records a finished or abandoned duel: the duel, its round log and item stats | `recordDuel` |
| `PUT /api/packs/[packId]/bests/[minigameId]` | Saves `{ score }` as the account's best, keeping the higher | `saveAccountBest` |
| `GET /api/packs/[packId]/bests/[minigameId]` | The account's best in that minigame | (the web reads it with the page) |
| `GET /api/packs/[packId]/due` | The account's due cards in the pack, most at risk first, which a solo duel works in early | `loadDueCards` |
| `GET /api/packs/[packId]/missed?kind=…` | The account's missed items for each prompt kind asked for, for a solo duel's comebacks | `loadMissedLists` |
| `GET /api/packs/[packId]/game-over?item=…` | Game over's reads: miss totals and word notes for the items one game missed | `loadGameOverReads` |
| `GET /api/packs/[packId]/daily` | Where the account stands today in the pack's daily challenge: the day, the streak, whether it is done. A daily run itself is recorded by `POST /api/duels`, with its `daily.day` | `loadDaily` |
| `POST /api/gauntlet` | Saves a finished Gauntlet run (a run sent twice is kept once), then expires the web's cached runs | `saveGauntletRun` |
| `GET /api/packs/[packId]/gauntlet` | The account's best Gauntlet run per mode | `loadGauntletBests` |
| `GET /api/packs/[packId]/leaderboards` | The pack's Gauntlet leaderboards, each mode's THIS WEEK and ALL TIME with the viewer's own row | `loadLeaderboards` |
| `GET /api/packs/[packId]/wordbook` | Every item of the account's Wordbook grouped by label, with FOCUS TODAY and PROGRESS; the app searches, filters and shows each group's first rows with core's rules | (the web reads it with the page) |
| `GET /api/packs/[packId]/words/[itemId]/stats` | An opened Wordbook row's stats (the web's own route) | (the web fetches it too) |
| `POST /api/versus` | Makes a room with `{ packId, minigame, random, direction, difficulty, raceText }`; answers the code and PLAYER 1's seat token, or `null` | `createRoom` |
| `POST /api/versus/find` | FIND OPPONENT with the same body: PLAYER 2's seat in an open room in the pack, or a new open room to wait in; answers the code and the seat token, or `null` | `findOpponent` |
| `POST /api/versus/[code]/join` | Takes PLAYER 2's seat; answers the seat token | `joinRoom` |
| `POST /api/versus/[code]/answer`, `…/race-words`, `…/rematch` | A round's answer, a race's finished words, a REMATCH press; each answers the room as it now stands | `answerRound`, `sendRaceWords`, `requestRematch` |
| `POST /api/versus/[code]/leave`, `…/saw-end` | Leaves the room (MENU); says the match's end was seen, which drops the web's cached Wordbook | `leaveRoom`, `sawMatchEnd` |
| `POST /api/versus/[code]/listen` | A one-use grant to listen on the room's channel | `listenToken` |
| `GET /api/packs/[packId]/versus-record` | The account's versus record (totals, head-to-head, recent matches) with its Versus rating in the pack | `loadVersusRecord` |

Every route but the leaderboards and the Versus rooms' answers 401 to a guest (FIND OPPONENT and the versus record included); the leaderboards give a guest the sign-in row, and the Versus room routes refuse a guest as their server actions do (no room made, a missing room). The Versus routes take the seat token in the same header as the room's `GET /api/versus/[code]` (ADR 0012); the app keeps it in memory, so a room is left when the app closes. Their live line is the local realtime stand-in in development, read with `expo/fetch`, so the app never reaches Ably off the live site (ADR 0022). The server's address is `EXPO_PUBLIC_API_URL`: `apps/mobile/.env.development` points it at the local web app (`http://localhost:3000`, so run `pnpm dev` too), and `apps/mobile/.env.production` points a Release build at the live site, `https://www.fluencyarcade.com` (Expo CLI picks the file by the build configuration). The Android emulator reaches the Mac's `localhost` after `adb reverse tcp:3000 tcp:3000`. To run signed in without a real account, make the dev database's Demo Player (`pnpm db:demo-account`) and put the value of the cookie it prints in `apps/mobile/.env.development.local` as `EXPO_PUBLIC_DEV_SESSION=<value>`: a development build then starts signed in as Demo Player.

## Versus

Two players race on Word Strike or Gap Guard in a private room (ADR 0012). The server is the referee: `src/features/versus/server/versus.ts` (server actions for what changes the room; browsers ask for the room through the route handler `src/app/api/versus/[code]/route.ts`, so a poll never queues in front of an answer) and the `src/features/versus/server/versus*.ts` modules beside it (`versusDeal.ts`, `versusAnswer.ts`, `versusSnapshot.ts`, with the pure match rules in `versusRules.ts`) deal the prompts (through `packages/core/src/features/versus/versusRounds.ts`, which builds rounds with the same pure modules solo uses, `wordStrikeRounds.ts` and `gapGuardRounds.ts`), check answers and decide each round in one conditional `UPDATE`, then publish the room's snapshot over Ably (`src/server/ably.ts`, REST only) on the live site, or the local stand-in (`src/server/localRealtime.ts`) everywhere else, chosen in `src/server/realtime.ts` (ADR 0022). Browsers never publish: they listen and enter the channel's presence over Ably's realtime protocol on a plain WebSocket (the stand-in sends the same messages as Server-Sent Events), with a token for their own room only (`src/features/versus/versusChannel.ts`, over core's `packages/core/src/lib/realtimeLine.ts`); the server asks Ably who is present to tell when a player has dropped. A rematch starts the next match in the same room. `src/features/versus/useVersusDuel.ts` replays snapshots through `duelReducer`, whose outcomes are *whose heart broke* (`loser: "you" | "rival" | null`), so the duel screen and each minigame's controls are shared with solo. The mobile app plays the same rooms through API routes over the same functions (`src/features/versus/server/versusRoutes.ts`, see Mobile app), with the client's rules in `packages/core/src/features/versus/`.

## Credits (Korean pack)

- Word selection: 국립국어원 (National Institute of Korean Language), *한국어 학습용 어휘 목록* (2003), nouns from grades A, B and C, which set their tiers 1, 2 and 3. KOGL Type 1 (attribution). <https://www.korean.go.kr/front_eng/down/down_02V.do?etc_seq=70>
- English answers: hand-edited, using glosses from [kengdic](https://github.com/garfieldnate/kengdic) (Joe Speigle and contributors) as reference. LGPL 2.0 or later; the repo README also offers MPL 2.0, and its `datapackage.json` lists CC BY-SA 3.0.

Credits are also in `packages/core/src/packs/ko-en/meta.json` and shown under the game screen.

## Credits (English pack for Korean speakers)

- Word selection and tiers: [FrequencyWords](https://github.com/hermitdave/FrequencyWords) (Hermit Dave), English, OpenSubtitles 2018. CC BY-SA 4.0. Korean meanings, notes and sentences were written by hand.

Credits are also in `packages/core/src/packs/en-ko/meta.json` and shown under the game screen.

## Credits (Spanish pack)

- Word selection and tiers: Hermit Dave, [FrequencyWords](https://github.com/hermitdave/FrequencyWords) (Spanish, OpenSubtitles 2018): each word's most frequent form ranked in the top 1,000, 3,000 or 6,000 sets tiers 1, 2 and 3 (ADR 0009). CC BY-SA 4.0.
- English answers: written by hand, with [English Wiktionary](https://en.wiktionary.org/) as reference. CC BY-SA 4.0.

Credits are also in `packages/core/src/packs/es-en/meta.json` and shown under the game screen.

## Credits (French pack)

- Word selection and tiers: Hermit Dave, [FrequencyWords](https://github.com/hermitdave/FrequencyWords) (French, OpenSubtitles 2018): each word's most frequent form ranked in the top 1,000, 3,000 or 6,000 sets tiers 1, 2 and 3 (ADR 0009). CC BY-SA 4.0.
- English answers: written by hand, with [English Wiktionary](https://en.wiktionary.org/) as reference. CC BY-SA 4.0.

Credits are also in `packages/core/src/packs/fr-en/meta.json` and shown under the game screen.

## Credits (Polish pack)

- Word selection and tiers: Hermit Dave, [FrequencyWords](https://github.com/hermitdave/FrequencyWords) (Polish, OpenSubtitles 2018): each word's most frequent form ranked in the top 1,000, 3,000 or 6,000 sets tiers 1, 2 and 3 (ADR 0009). CC BY-SA 4.0.
- English answers and gap sentences: written by hand, with [English Wiktionary](https://en.wiktionary.org/) as reference for meanings and inflection tables. CC BY-SA 4.0.

Credits are also in `packages/core/src/packs/pl-en/meta.json` and shown under the game screen.

## Credits (Japanese pack)

- Word selection and tiers: Jonathan Waller's [JLPT vocabulary lists](https://www.tanos.co.uk/jlpt/) (tanos.co.uk): N5, N4 and N3 words are tiers 1, 2 and 3 (ADR 0009). CC BY.
- English answers and readings: written by hand, with [JMdict](https://www.edrdg.org/jmdict/j_jmdict.html) (Electronic Dictionary Research and Development Group) as reference. CC BY-SA 4.0.

Credits are also in `packages/core/src/packs/ja-en/meta.json` and shown under the game screen.

## Credits (Chinese pack)

- Word selection, tiers and pinyin readings: drkameleon's [Complete HSK Vocabulary](https://github.com/drkameleon/complete-hsk-vocabulary) (HSK 2.0 lists): HSK 1 and 2 words are tier 1, HSK 3 tier 2 and HSK 4 tier 3 (ADR 0009). MIT.
- English answers and gap sentences: written by hand, with [CC-CEDICT](https://cc-cedict.org/wiki/) (MDBG) as reference for meanings and readings. CC BY-SA 4.0.

Credits are also in `packages/core/src/packs/zh-en/meta.json` and shown under the game screen.
