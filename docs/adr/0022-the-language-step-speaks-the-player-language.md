# The language step speaks the player language

Amends ADR 0001. Before this, the language step was always in the default interface language (English), so a player could find their way back from any pack, and it listed every pack, the ones taught from Korean labelled "한국어 사용자용" among the English ones (#470).

**The language step is in the player language and lists only the packs taught from it.** The **player language** is the base language a player speaks, one of the languages with interface text (today English and Korean). For an account it is the language saved in the account menu's I SPEAK dialog, if set; otherwise, and for guests, the highest-ranked language in the browser's `Accept-Language` that has interface text, and English when there is none (no header, as from a crawler, or only other languages). The step (`/` on a first visit, and `/language`) reads it in its Suspense hole, shows its words and `lang` in that language, and offers `listPacksFor(playerLang)`. A player can always read the step, since it is in the language they speak, so the "always in English" rule goes.

**It is saved on the account, not in a cookie.** One nullable `player_lang` column on `user`, null meaning "follow the browser" (Matt, 2026-12-05). The account is read on the server with every page already, and a guest's header comes with every request, so there is nothing to copy into a cookie. Guests can't change it: detection only, and signing in to change it (Matt). Saving a language the chosen pack isn't taught from sends the player to `/language` to pick a course for it.

**After a course is picked, the interface still follows the chosen pack's base language** (ADR 0001): a pack's meanings and hints are in its base language, so the rest of the interface matches them. An interface language separate from the pack is #402.

**The static shell is unchanged:** its words are in the default interface language and hold their place unseen (`shellText`) until the hole knows the player language. Which tiles the step offers depends on the player language too, so the fallback holds the English step's six tiles unseen as well: an English speaker's step fills in without moving, and a Korean speaker's single tile takes their place (only on a reload; a client navigation gets the step prefetched).

## Considered options

- **A language chosen on the language step itself.** Rejected (Matt): it is saved to the account, so it lives with the account's other settings in the account menu.
- **A cookie copy of the player language.** Rejected: the account and the header are already read on the server for each request.
- **Skipping the step when the player language has one course.** Rejected: the screen stays the same for everyone and fills in as courses are added.
- **Hreflang or a per-language `/`.** Left out: `/` stays indexed and crawlers get the English page.
