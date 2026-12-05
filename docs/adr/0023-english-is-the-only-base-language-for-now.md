# English is the only base language for now

English for Korean speakers (`en-ko`, learned from Korean) was the one pack with a base language other than English. Every base language needs its own accepted answers, meanings, notes, feedback phrases and hints written and checked in that language, and its own interface text kept in step with English. That is too much work to keep right for one pack, so every course is learned from English for now (decision: Matt, 2026-12-05).

**The pack stays in the repo, hidden.** Its registry entry in `src/packs/index.ts` carries `hidden: true`, and `listPacks` leaves it out. Everything that lets a player choose or play a pack reads `listPacks`: the language step, the pack cookie (`readChosenPack`), the old browser storage carried over, server actions (choosing a pack, duels, versus rooms, gauntlet runs, best scores) and the credits. A `wd-pack` cookie still naming `en-ko` is an unknown pack, so that player is sent back to the language step to pick a course. The pack's content is still checked by `pnpm check:packs`, and accounts' word history in it still resolves (ADR 0007).

**The Korean interface text stays too** (`src/i18n/ko.ts`, ADR 0001). Nothing shows it while the pack is hidden; it is kept so the pack can come back by removing the flag.

## Considered options

- **Delete the pack and the Korean interface text.** Rejected: the content was written by hand and may come back; history ids must keep resolving.
- **Drop Korean from the interface languages, which already hides a pack without interface text.** Rejected: `ko.ts` would become unused code, and it would hide the pack for the wrong reason.
