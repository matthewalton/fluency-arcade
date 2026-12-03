# Code standards

Every agent follows these when building, and the reviewer checks every PR against them (see Review in `docs/agents/orca-bot.md`). Each rule says why in one line and, where it helps, points at code that already does it. Words in **bold** are `GLOSSARY.md` terms.

## 1. Correctness

- **Handle the empty and odd cases the game really has**: an empty pool after a difficulty or retired-item filter, a pack with no gap sentences (`Minigame.hasContent`), a guest (`null`) next to an account, a list that hasn't loaded yet. Why: a draw must never deal from an empty pool, and a guest must never see or send account data. See the practice duel's fallback in `startDraw` (`src/game/useDuel.ts`).
- **Retired items are never asked, but their ids still resolve.** Draws read `askableWords`/`askableGaps`; word history checks every id, retired ones included (`lookup` in `src/server/history.ts`). Why: ADR 0007, history outlives content.
- **Timers and async calls can't land late.** Clear intervals and timeouts in the effect cleanup, and guard a promise that sets state with a `live` flag (`useLastMissed`, the missed list in `useDuel`). Why: a duel left mid-fuse or a pack switched mid-load must not dispatch into the next one.
- **Races are settled by the server, not by timing.** A versus round is won by one conditional `UPDATE … WHERE outcome IS NULL` (`answer` in `src/server/versusRoom.ts`), and every server action is safe to repeat (a duel's browser-made `id` keeps a double send to one row). Why: ADR 0012; two browsers and a retry must agree.
- **async/await, never promise chains.** Write `await` inside `try` / `catch` / `finally`, not `.then()`, `.catch()` or `.finally()` (`promise/prefer-await-to-then`, strict). A call nobody waits for is an `async` function with its own `try`/`catch`, started with `void` (the loader in `useDailyStatus`, `sendDuel` in `src/lib/history.ts`). Why: one shape for every async path, where the error handling sits next to the code it guards and reads top to bottom.
- **Don't swallow errors silently.** A `catch` either shows the player something or carries a comment saying what happens instead (`// Offline: no comebacks this time.`). Server code throws or logs; it never returns success it didn't have. Why: an empty catch hides the bug and the reader can't tell it was meant.
- **The server checks everything the browser sends.** Server actions take `unknown`, parse with a strict zod schema and check ids against the pack (`duelSchema` and `isValidRound` in `src/server/history.ts`). Why: anyone can call a server action.

## 2. TypeScript

- **`strict` stays on; no `any`, no `@ts-ignore`, no unchecked `as`.** The one deliberate exception is the pack JSON casts in `src/packs/index.ts`, which `pnpm check:packs` validates instead (so zod stays out of the browser). Narrow `unknown` with zod or a type guard (`isBestEntry` in `src/server/progress.ts`). Why: a cast is a type hole the compiler can't see.
- **Strict lint, type-aware.** ESLint runs typescript-eslint's `strictTypeChecked` rules with type information, as errors: no `any` flowing into typed code, no `!` non-null assertions, no promise left floating (mark one that is meant to run on its own with `void`), no condition the types say is always true or false. Where an array or record lookup can come back empty, say so in the type (`.at(0)`, `Partial<Record<…>>`) instead of guarding a value the type calls certain. Why: these are the type holes and lost errors the compiler alone lets through.
- **Every disable says why.** An `eslint-disable` comment names its rule and gives a reason after ` -- `; a blanket `eslint-disable` with no rule, and `@ts-ignore`, are errors; `@ts-expect-error` needs a description; a disable that no longer silences anything fails. Why: a silenced check with no reason can't be judged, and a stale one hides the next real hit.
- **Derive types from the schema that already exists**: `z.infer` for packs (`src/packs/types.ts`) and server input (`DuelRecord`), `$inferSelect` for tables (`Room` in `src/server/versusRoom.ts`), `as const satisfies` for shared lists (`DIRECTIONS`, `PROMPT_KINDS`). Why: one source of truth, no drift.
- **Unions over flags, and every case handled.** Model state as discriminated unions (`DuelAction`, `Phase`, `Reason`); a `switch` on one covers every member, ending in a `never` check when it has a `default`. Why: adding a member then fails to compile where it isn't handled.
- **`null` means "doesn't apply", not "not loaded"** where both exist: `best: null` is a guest, a missing key in `MissedLists` is still loading. Write which one in the doc comment. Why: guest vs account is decided by these values.

## 3. Modern React and performance

React 19 and Next.js 16 App Router. Read `node_modules/next/dist/docs/` before using a Next API; it differs from older versions.

- **Pages keep a static shell; the pack and the session are read in a Suspense hole.** Each page renders its screen in one `<Suspense>` hole that reads the chosen pack's cookie and the session on the server (`InScreen`, or the page's own hole when it loads more, as `/` and `/study` do; ADR 0018), and hands them to the screen through `ScreenProvider`. Account data comes from `server-only` functions in `src/server/data/`, each with `"use cache: private"` and a tag the mutating server action updates, loaded in parallel in that hole. `"use server"` files keep mutations, and only the reads a screen makes after the player acts with no page render (`src/server/reads.ts`). Why: the account's parts of each screen are in the first render, and the router still caches and prefetches pages.
- **Server-only code imports `server-only`** (`src/server/db.ts`, `auth.ts`), and secrets are read on the server only. Nothing that needs the database, zod or a secret ships to the client. Why: bundle size and leaked keys.
- **No effect for derived state.** Compute it in render, or reset state by a key during render (`useLastMissed` keys its state by user and pack). Effects are for timers, subscriptions and server calls. Browser-only values come from `useSyncExternalStore` with a server snapshot (`useTabMemory` in `src/components/wordbook/`), not a mount effect. Why: an extra render and a flash of wrong content.
- **Game rules live in the pure reducer**, controllers wire them to clocks and servers (`duelReducer` vs `useDuel`/`useVersusDuel`). Timed actions carry `at` so the reducer stays pure. Why: ADR 0002, versus reuses it, and it can be tested.
- **Stable keys**: an id when a list can reorder, grow in the middle or shrink; an index only for lists fixed while shown (fuse segments, the review list at game over). Why: index keys on changing lists mix up state and effects.
- **Stream only what is per request.** A page that needs a request value (the session, the pack's cookie, route params) wraps that part in `<Suspense>` so the shell stays static (`src/app/versus/[code]/page.tsx`), and reads its account data on the server in that hole, not through a server action after the page has loaded. Why: the shell renders at build time and paints at once.
- **Memo only where it pays**: a `useMemo` that keeps an object prop stable for an effect's deps (`opts` in `GameScreen`) is fine; wrapping cheap components in `memo` is noise. Disabling `react-hooks/exhaustive-deps` needs a comment saying why. Why: memo has a cost and hides real dependency bugs.

## 4. Simplicity and reuse

- **The smallest change that does the job.** No options, props or config nobody asked for; no abstraction for one caller. Why: every knob is code to read and test.
- **Reuse before adding**: `isAcceptedAnswer` for any answer check, `LangSpan`/`Template` for tagged text, the registry helpers for pack content, `RULES`/`VERSUS` in `src/config/game.ts` for numbers, `strings.ts` for copy, the shared controls in `src/components/ui/` (ADR 0013), the existing CSS modules and `--s`/`--px` for sizing. Why: two copies drift.
- **No dead code**: remove what the change made unused, and no commented-out code. `pnpm knip` fails CI on an unused file, export or dependency; an export only its own file uses isn't exported. A real false positive goes in `knip.json` with a comment saying why. Why: it misleads the next reader.
- **Comments say why or what a value means, in glossary terms**, not what the next line does. Name things with **glossary** words (`round`, `fuse`, `missed item`, never `question`, `timer`, `weak word`). Why: one vocabulary in code, issues and the game.

## 5. Size, state and structure

ESLint enforces the size limits and the re-export ban (`eslint.config.mjs`), so CI fails without a reviewer; the reviewer grades the state and hand-rolled-code rules. ADR 0017 says why.

- **Small files and components.** A component file (`.tsx` in `src/components/` or `src/app/`) stays at or under **200 lines**, any other `.ts` file in `src/` at or under **300**, and a component function at or under **80**, not counting blank lines and comments. A file that grows past the limit is split by what it does (one screen part per file, its hooks in their own file next to it), not by moving code into a "utils" file. Data files are exempt: `src/i18n/strings.ts`, `src/server/schema.ts`, `src/packs/schema.ts` and pack JSON. Files that were already too big sit in one shrink-only grandfather list in `eslint.config.mjs`: remove a file once it fits, never add one. Why: a 900-line screen can't be read, reviewed or changed safely.
- **No re-exports.** Never `export … from`, `export *` or `export { x as y }`, and no `index.ts` barrel files. Import from the file that defines the thing; a thing that needs another name is renamed where it is defined. Why: one place to find each thing, and no alias chains.
- **As little state as possible.** Before adding `useState`, check in this order: can it be computed in render from props or other state? Can it live in the URL (`searchParams`, the route) so it survives a reload and the back button? Is it server data (load it in a Server Component or through a server action with Next's caching, not copied into state)? Is it a form (`useActionState`, `<form action>`)? Only what is left is local state. Three or more related `useState`s that change together become one `useReducer` or one object, and a component with more than **4** `useState` calls is a review finding (Medium). Why: every piece of state is something to keep in sync.
- **Framework and libraries before hand-rolled code.** In this order: what Next.js or React already does (caching, `"use cache"`, prefetching through `Link`, `useOptimistic`, `useActionState`, `useTransition`, Suspense); then the web platform (`Intl`, `URLSearchParams`, `AbortController`, dialogs through the shared `Dialog`); then a dependency already installed (zod, Radix, Drizzle); then a well-maintained, free npm library. Hand-written code for a solved problem (a cache, a date formatter, a debounce, a fetch-retry loop, a focus trap) carries a comment saying why the options above don't fit. Why: framework code is tested and documented, ours isn't; the hand-written Wordbook cache proved unusable.

## 6. Accessibility

- **Real elements, through the shared set**: `Button` from `src/components/ui/` for actions (it renders `<button type="button">`), `<a>`/`Link` for navigation, `<input>` with a label, and the shared `Dialog` (Radix Dialog) for modals, `Menu` for menus, `ToggleGroup` for a one-of-several switch and `Tabs` for tabs (`MinigameCards`, `LanguageStep`, ADR 0013). No clickable `div`, no hand-built open state or key handling for a menu or dialog. Why: keyboard, focus and screen readers come for free, and every control shares one focus style.
- **Keyboard focus is the shared pixel corners.** `:focus-visible` draws four teal corners with an ink edge just outside the control and its shadow, from the one rule in `src/app/globals.css`; never add an `outline` or another focus style. A control with an offset shadow sets `--focus-shadow` to the offset, one without the usual 4px border sets `--focus-border`, and an `<input>` or `<select>` sits in a `data-focus-field` wrapper (it can't draw `::after`). Why: one style that reads on the dark grid and the white board (round 36, option C) and never moves anything.
- **Playable by keyboard**: focus moves to the answer input on each new prompt and to the next action at game over (`WordStrike.tsx`), Enter submits, Escape closes a dialog. Text input never submits during IME composition (check `isComposing` and `keyCode 229`, as in `WordStrike.tsx`). Why: Korean, Japanese and Chinese typists would submit half a word.
- **`lang` and `dir` on every target- or base-language text**, taken from the pack (`LangSpan`, `FeedbackBand`). Why: screen readers and line breaking pick the right language; ADR 0001.
- **Contrast and size**: text keeps at least 4.5:1 on the dark grid, and sizes scale with `--s`. Hearts and icons that carry meaning have a text label or `aria-label`; decorative ones are `aria-hidden`. Why: the game is read fast, under a fuse.
- **Respect `prefers-reduced-motion`**: each CSS module ends with a `@media (prefers-reduced-motion: reduce)` block that stops shakes, sparks and flashes. Why: motion sensitivity.

## 7. Architecture and ADRs

Follow every ADR in `docs/adr/`. A change that breaks one needs a new or updated ADR in the same PR, agreed with Matt. ADR 0004 lists directions not to bring back.

- **No language specifics in game code** (ADR 0001). Words, gap sentences, fonts, text direction, word-break, feedback phrases and matching settings live in `src/packs/<id>/` JSON; components never name a language, script or font.
- **Pack content only through the registry** (`src/packs/index.ts`; ADR 0007). Every item and prompt has an `id` that is never changed or reused; retire an item instead of deleting it.
- **All interface text in `src/i18n/strings.ts`.** No literal copy in components.
- **Outcomes are whose heart broke** (ADR 0002): `{ loser, reason }`, never "correct: true".
- **Answers are strictly right or wrong** via `src/lib/matching.ts`; no partial credit (ADR 0004).
- **Guest first** (ADR 0006, 0008): nothing requires signing in, but only accounts keep anything. No best scores or word history in the browser; `localStorage` is only for settings like sound and the game options (ADR 0011), read and written inside try/catch; the chosen language is a cookie.
- **Database only on the server**, through `src/server/`; the browser never talks to Postgres or Ably's publish API (ADR 0012).
- **Migrations work with the code that is live now** (ADR 0014). They are additive only: new tables, and new columns that are nullable or have a default. Never drop, rename or change the type of something the live code uses in the same PR as the code change; a destructive change takes two PRs, first stop using it, then drop it once that is deployed. A migration already on `main` is never edited. Why: the migration reaches prod before the new code does, and stays applied if the build fails after it. A break is graded High.
- **Two fonts**: Pixelify Sans for short game text (titles, minigame names, buttons, scores, labels); the pack's one smooth rounded font (`fonts.words`, Jua for Korean) for every target- or base-language word and anything read as sentences (descriptions, how-to steps, credits). Pixelated prompt text and pixel body text were rejected.
- **Pixel style everywhere**: hard square edges, 4px borders, unblurred offset shadows, `steps()` motion only. The one soft edge is the light blur of the page behind a dialog (ADR 0013). Sizing steps through `--s` and `--px` in `src/app/globals.css`; the dark grid covers the whole page.
- **New screens follow an agreed board on the design canvas** (`docs/design.md`).

## 8. Formatting and naming

Tools enforce these (`pnpm format:check`, `pnpm lint`, `pnpm lint:css` in CI, and the husky pre-commit hook), so CI fails without a reviewer.

- **Prettier decides formatting; never hand-format.** Prettier with its defaults formats TS, TSX, JS, CSS, JSON and YAML (not Markdown or pack JSON). The pre-commit hook runs ESLint `--fix`, Stylelint `--fix` and Prettier on staged files; run `pnpm format` if it didn't run. Why: no diff or review is ever about spacing.
- **Imports sorted in groups**: Node built-ins, packages, `@/` paths, relative imports, then styles (shared CSS modules before the file's own). `simple-import-sort` fixes it. Why: one order to scan, no merge conflicts over import lines.
- **One way to write each thing**: `===` (`== null` is the one exception, it means null or undefined), braces on every `if`, `import type` for types, self-closing empty elements, no `{"…"}` around plain strings in JSX, no `console.log` (`console.warn`/`error` only; scripts may print). Why: consistent code reads faster and hides fewer slips.
- **Names**: components and types `PascalCase`, hooks `useX`, everything else `camelCase`, constants `UPPER_CASE` or `camelCase`. Files: components `PascalCase.tsx`, other modules `camelCase.ts`, Next.js route files as Next.js names them (`page.tsx`, `route.ts`, `[code]/`). CSS classes and keyframes are `camelCase`, because TypeScript reads them as `styles.someName`. Why: the name says what kind of thing it is, and a file is found from its import.
- **Blank lines between statements**: one before and after every `if`, loop, `switch`, `try` and multi-line block, one before every `return` (unless it opens its block), and one after a group of `const`/`let`/`var` declarations (consecutive ones stay together). `@stylistic/padding-line-between-statements` fixes it. Why: each step of a function reads as its own paragraph, and Prettier keeps blank lines but never adds them.
- **CSS property order** follows `stylelint-config-recess-order` (position, box, type, visual). Why: the same property is always in the same place in a block.
- **Strict accessibility lint**: jsx-a11y's strict preset. A deliberate exception (focus moved at game over, a keyboard handler on a Radix or tile group) is a disable with its reason. Why: section 6, checked by a tool.

## 9. Tests

- **Logic changes come with `node --test` tests** in a `*.test.mts` next to the module (`src/lib/random.test.mts`): game rules and the reducer, draw order, matching, scoring, and server checks. Pure functions first; that is why rules live in the reducer and `src/lib/`. Why: these are the rules players notice when they break.
- **Test first: red, green, refactor.** Game logic, the reducer, server checks and pure helpers in `src/lib/` are built test-first: write the failing `*.test.mts` test, make it pass with the least code, then tidy up. Builders use the `/tdd` skill (`mattpocock-skills:tdd`), and the PR description says which tests were written first. UI layout and CSS are exempt; they are checked in the browser. Why: a test written after the code tends to check what the code does, not what the rule says.
- **Checks green before review**: `pnpm format:check`, `pnpm check:packs`, `pnpm lint`, `pnpm lint:css`, `pnpm knip`, `tsc --noEmit`, `pnpm test` and `pnpm build` (`.github/workflows/checks.yml`). UI changes are also checked in the browser at desktop and phone width.

## Severity

Every review finding gets one grade:

- **High**: a bug or wrong behaviour, a security or data issue, an accessibility blocker, breaking an ADR, a file or component over a size limit outside the grandfather list, a re-export, adding a file to the grandfather list, a strict TypeScript lint error, a promise chain (`.then`, `.catch`, `.finally`), an unexplained or unused disable, unformatted code or a broken formatting, naming or CSS lint rule (section 8), or dead code knip reports (CI fails on all but the grandfather list anyway). Fixed before the PR is ready.
- **Medium**: a real cost to maintainability or performance, missing tests for changed logic or logic whose test wasn't written first, too much state (section 5), hand-rolled code for a solved problem with no why-comment, a type hole, or an outdated React pattern with a real downside. Fixed before the PR is ready, unless the builder explains in the PR why not.
- **Low**: naming, small simplifications, nits. The builder fixes them or lists them in the PR as possible follow-ups.

Findings on code the PR didn't touch aren't graded; the reviewer may suggest them as `found-by-bot` issues instead.
