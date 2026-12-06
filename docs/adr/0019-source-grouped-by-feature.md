# Source grouped by feature

The source is grouped by the feature it serves (#291). Everything for one area of the game sits in one folder, so a file is found from the area it belongs to rather than from flat lists of 100+ unrelated files in `src/components`, `src/lib`, `src/game` and `src/server`.

```
apps/web/src/
  app/                 Next.js routes and api handlers (never moved)
  features/<area>/     an area's components, CSS modules, hooks, logic and tests
    server/            that area's server actions and queries
      data/            that area's reads made with each page in its Suspense hole (ADR 0018)
  game/                the duel engine shared by every mode
    minigames/
      index.ts         the registry
      shared/          parts several minigames use
      <minigame>/      one folder per minigame
  components/          site-wide parts only; ui/ (ADR 0013) and icons/
  lib/                 generic helpers and hooks only
  server/              server infrastructure only: db, schema, auth, session, Ably, word history, shared reads
  i18n/ config/ fonts/
```

Since ADR 0025 the repo is a workspace: this tree is the web app's, in `apps/web/src/`, and the plain rules, packs and interface text sit in `packages/core/src/` under the same folder names (`game/`, `game/minigames/<minigame>/`, `features/<area>/`, `packs/`, `lib/`, `config/`, `i18n/`).

The areas are `hub`, `single-player`, `duel` (the duel screen the modes share), `versus`, `gauntlet`, `daily`, `study`, `wordbook`, `anki`, `coach`, `leaderboard`, `learn`, `legal`, `account`, `language`, `settings` and `sound`.

**Placing rule.** A file goes in the area it serves, in the workspace that can hold it: plain TypeScript rules both apps play by go in `packages/core/src/`, at the path they would have in the web app (the Gauntlet's rules are `packages/core/src/features/gauntlet/gauntlet.ts`); anything that touches React, Next.js, the DOM or the server stays in `apps/web/src/`. A file several areas use goes in the area that owns its meaning, or in `src/components`, `src/lib` or `src/server` (or core's `lib/`) only when it is truly generic. Folder names are kebab-case glossary terms; file names keep their usual case (`docs/standards.md` section 8). There is no "utils" or "common" folder, and no barrel `index.ts` or re-export (ADR 0017).

A component and a logic module that share a name in one folder (`Stik.tsx` and `stik.ts`, `Gauntlet.tsx` and `gauntlet.ts`, `VersusBand.tsx` and `versusBand.ts`, `KeyboardTip.tsx` and `keyboardTip.ts`) are told apart on a case-insensitive file system by importing the component with its extension (`./Stik.tsx`); the logic module keeps its usual import.

**Lint follows the folders.** The shared rules are in the root `eslint.config.mjs`, and each workspace's own config adds to them with globs relative to its folder. The 200-line component limit covers `src/features/**/*.tsx`; the no-`"use client"` rule covers the `.ts` files in `src/features/**` and `src/game/**`; and the "client files never import server data" guard matches any `server/data/` folder under `src/`.

The move was one commit of pure moves (each file kept its name and contents; only import paths changed), so its merge commit goes in `.git-blame-ignore-revs`. Older ADRs name the paths of their time.

## Considered options

- **Keep the layer folders** (`components`, `lib`, `game`, `server`) and add subfolders inside each. Rejected: one feature would still be spread over four trees, its server code far from its screen.
- **Move `scripts/` and `e2e/` into folders too.** Rejected: ten files each, too few to need them.
- **Move the routes in `src/app/` into the features.** Rejected: Next.js needs routes and api handlers in `src/app/`.
