# English is the only interface and base language for now

English for Korean speakers (`en-ko`, learned from Korean) was the one pack with a base language other than English, and Korean the one interface language besides English (ADR 0001's 2026-12-04 update). Every base language needs its own accepted answers, meanings, notes, feedback phrases and hints written and checked in that language, and its own interface text kept in step with English. That is too much work to keep right for one pack, so every course is learned from English and the interface is English only, for now (decision: Matt, 2026-12-05). The player still picks which language to learn on the language step; there is no choice of their own language.

**The pack stays in the repo, hidden.** Its registry entry in `src/packs/index.ts` carries `hidden: true`, and `listPacks` leaves it out. Everything that lets a player choose or play a pack reads `listPacks`: the language step, the pack cookie (`readChosenPack`), the old browser storage carried over, the language pages, server actions (choosing a pack, duels, versus rooms, gauntlet runs, best scores) and the credits. A `wd-pack` cookie still naming `en-ko` is an unknown pack, so that player is sent back to the language step to pick a course. The pack's content is still checked by `pnpm check:packs`, and accounts' word history in it still resolves (ADR 0007).

**What exists only for another interface or base language is removed**: the Korean interface text (`src/i18n/ko.ts`), the interface language taken from the chosen pack's base (the request config now always gives English and reads no cookie), the wrapper that switched a pack's screen to its interface language and set `<html lang>`, the rule hiding fallback words until the interface language was known, the pack tile's "who it is for" line (`audience`) and the check that a language page's pack is learned from English. next-intl stays: all interface text is still read through it, from `en.ts`.

Bringing a base language back means restoring these from git history (this ADR's PR) and removing the pack's `hidden` flag.

## Considered options

- **Delete the pack.** Rejected: its words, meanings and notes were written by hand and may come back; history ids must keep resolving.
- **Keep the Korean interface and its switching, unused.** Rejected: code no player can reach still has to be read, tested and kept in step with every new message.
- **Drop next-intl.** Rejected: the app's interface text is built on it, and it costs nothing with one language.
