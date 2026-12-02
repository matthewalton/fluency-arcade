# Code size, state and structure

Agents wrote most of this code, and left huge components (the Wordbook screen grew past 900 lines), re-exports, a lot of state and hand-written solutions to problems the framework already solves (the Wordbook's own cache proved unusable). So the code standards gain a section, **Size, state and structure** (`docs/standards.md` section 5, #196), and a test-first rule, and ESLint enforces what it can so CI fails without a reviewer.

**Size.** A component file stays at or under 200 lines, any other `.ts` file under `src/` at or under 300, and a component function at or under 80, blank lines and comments not counted (`max-lines`, `max-lines-per-function`). That is big enough for a real screen part and small enough that a 900-line screen can't come back. Data files (`strings.ts`, the database and pack schemas, pack JSON) are exempt. A file past the limit is split by what it does, not into a "utils" file.

**Grandfather list.** The files already over a limit when the rule arrived sit in one commented block in `eslint.config.mjs` with the size rule it breaks turned off (a file over the function limit can't grow past the file limit). It is shrink-only: a file leaves once it fits, and adding one is a High review finding. Only the two worst, the Wordbook and Versus screens, get refactor tickets now; the rest shrink when a feature touches them.

**No re-exports.** `export … from`, `export *`, `export { x as y }` and exporting a name that was imported are lint errors, so every thing has one place it is defined and imported from, and a barrel file can't be written. The two `index.ts` files that exist (`src/packs/index.ts`, `src/game/minigames/index.ts`) are registries that define things, not barrels, so no separate check bans the file name.

**State and hand-rolled code are graded by the reviewer.** ESLint has no reliable count of `useState` calls, and a custom rule for it would itself be hand-rolled code; so more than four `useState`s in a component, or hand-written code for a solved problem without a comment saying why, is a Medium finding. The order of preference is framework, web platform, installed dependency, free npm library, then hand-written with a why. Adding a free, permissively licensed library (ADR 0015) needs no sign-off from Matt.

**React Compiler rules.** `eslint-plugin-react-hooks` 7, already installed through `eslint-config-next`, checks for setting state in an effect or during render, reading refs during render, impure render, mutating values React owns and components made during render. They stay errors in our config whatever the Next preset defaults to.

**Strict TypeScript lint, explained disables and a dead code check** (Matt, 2026-12-02). ESLint also runs typescript-eslint's `strictTypeChecked` rules with type information (`projectService`), as errors: no `any`, no `!` non-null assertions, no floating promises, no conditions the types call certain. Three options are loosened because the strict default flags code that is fine: `test()` and `describe()` from `node:test` may float (the runner awaits them), an arrow shorthand may return a void call (`onClick={() => setOpen(true)}`), and numbers may sit in template strings. Without `noUncheckedIndexedAccess` the types call an empty database result or a past-the-end index certain, so those lookups use `.at()` or `Partial<Record<…>>` instead of dropping the guard; turning the compiler flag on is its own change (about 300 errors). Every `eslint-disable` names its rule and gives a reason, `@ts-ignore` and blanket disables are banned, `@ts-expect-error` needs a description, and an unused disable fails (`@eslint-community/eslint-plugin-eslint-comments`). `pnpm knip` fails CI on unused files, exports and dependencies; a false positive goes in `knip.json` with a comment. All three are free dev dependencies with no service behind them.

**Test first.** Game logic, the reducer, server checks and pure helpers are built red, green, refactor with the `/tdd` skill (this absorbs #79), and the PR says which tests came first. UI layout and CSS are exempt and are checked in the browser.

## Considered options

- **Fixing every big file at once.** Rejected: one huge, risky PR; the shrink-only list gets the same result as features touch each file.
- **A custom ESLint rule counting `useState`.** Rejected: hand-rolled, and the reviewer judges "related state that changes together" better than a count.
- **Warnings instead of errors for the size limits.** Rejected: warnings don't fail CI, and the point is that CI catches it without a reviewer.
