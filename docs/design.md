# Design canvas

Every Fluency Arcade mock-up lives on a design canvas (private artifacts), and only there; the repo keeps no copy. Each round explores two to four options for one screen or feature, as boards; the agreed one is then built in `src/`. New screens follow an agreed board (AGENTS.md, Working on a feature).

There are two long-lived canvases and a small one per open round:

- **Current canvas**, https://claude.ai/artifact/CkFtR7tDWH1riUSWJYoF8A: the boards that shipped or are agreed (117), one **page per area** (use the page selector at the top left): Hub and language step (18 boards), Single player (24), Versus (19), Study and Wordbook (16), Duel (31), Account (9). Open it on the Hub page.
- **Archive canvas** (read-only), https://claude.ai/artifact/9HsPT5gf5UN9NRocnbhxvW: every other board (191, plus 12 `*Src` copies), under its original name: options that were not built, earlier rounds, history. Board frames are locked.
- **A round canvas** for each design round in progress (see "Design rounds" below).

All are private. Pages are in one file, so a board on one page can import a board on another: the Versus and Study and Wordbook pages use the source boards `LayoutSet` (Single player page) and `NavDoorsHub`, `NavKit*` (Hub page). It is not known whether the canvas skips loading the boards of pages that are not open; if the file is slow, split an area into its own canvas.

The old single canvas with all 27 rounds, https://claude.ai/artifact/4aRo9VYK8D2ZWZp2Nifpis, stays as an untouched backup until Matt removes it. Old issues, specs and code comments that link to it still open; the board names in them (`DifficultyRow`, `LayoutSet*`) resolve in the current canvas or the archive.

## Reading a board

- Open one board in a browser at `<canvas link>#artboard-<Board>`, for example `https://claude.ai/artifact/CkFtR7tDWH1riUSWJYoF8A#artboard-DifficultyRow`. Open it on its area's page (see "Where the shipped boards live" below, or the page selector); a board that is on no page of the current canvas is in the archive.
- Agents with the Artifact tool read a board's source as the canvas file `project/<Board>.dc.html` (`read` with that `path`; a `files` listing shows every board). The markup and inline styles carry the exact colours, sizes, borders, shadows and spacing; the `<style>` block holds the `steps()` keyframes; the `<script type="text/x-dc">` class at the bottom holds the states and sample data (`renderVals()` returns the values the `{{…}}` placeholders take).
- `<sc-for>` repeats its contents for each item in a list, `<sc-if>` shows them only when a value is true, and `<dc-import name="X" …>` reuses board `X` with the props given (many small boards are just one import of a bigger one).
- `project/canvas.json` is the canvas layout: where each board sits and the group titles.
- Specs and issues name the agreed boards and link them; code comments name the board (`DifficultyRow`).
- A board can only import boards in its own canvas, not across canvases. The archive therefore holds `*Src` copies (`LayoutCalmSrc`, `NavDoorsHubSrc`, `VersusRoomSrc`, …) of source boards that live in the current canvas under the original name, so the archived wrappers still render. Look up the original name in the current canvas, not the copy.

## Where the shipped boards live

Each page of the current canvas holds the boards of one screen group. The table below says what is on each; the "What was built" table says which round each board came from.

| Page | Boards |
| --- | --- |
| Hub and language step | `NavDoorsLanguage`, `LayoutOptsLanguage*`, `LayoutCalmHub*`, `NavSplitHub`, and their phone boards |
| Single player | `TitleStrike`, `TitleGap`, `MinSplit`, `StartSplit`, `StartCarousel`, `InactiveDark`, `TypeC`, `ToggleOutline`, `DifficultyRow`, `DifficultyPhone`, `NavDoorsSingle`, `LayoutSet`, `LayoutSetCardDesk`, `LayoutSetSingle*`, `LayoutSetDialog*`, `LsCardOn*` (Listening's card, round 32) |
| Versus | `NavDoorsVersus`, `LayoutSetVersus*`, `VersusTitleBar`, `VersusWaitSlots`, the versus duel and game over (`VersusDuel`, `VersusOverPanel`) and their phone boards, and the waiting room of round 27 option A (`VersusRoom*`, #137, agreed, not yet built) |
| Study and Wordbook | `NavDoorsStudy`, `LayoutSetWordbook*`, `Wordbook*`, `TitleWordbook*`, `EndOverWordbook`, `WordbookRowExpand*` |
| Duel | `ReadyBare`, `ReadyCount`, `DuelPath`, `DuelCabinet`, `DuelTimerWord`, `DuelFinal*`, `DuelPhone*`, `DuelGap*`, `DuelGapPhone*`, `EndLastMiss`, `EndOver*`, `StageB`, `ComebackSparks`, and Listening (round 32: `LtE*`, `LtReady*`, `LtOver*`) |
| Account | `SignIn*`, `EndOverGuest`, `AccountLinkList*` |
| Source boards | The bigger boards the wrappers import sit on the page of the area that uses them first: `LayoutCalm`, `LayoutOpts`, `NavDoorsHub`, `NavKit*` on Hub, `TypeSplit` on Single player, `AccountLink` on Account; not designs of their own |

The archive holds the rest: for example `Attract*`, `HowToGap`, `MinExplain`, `MinFocus`, `ReadyRule`, `ReadyPhoneRule`, `Inactive*` except `InactiveDark`, `TypeB`, `TypeSwap`, `Toggle*` except `ToggleOutline`, `DuelTower`, `DuelTimer*` except `DuelTimerWord`, `DuelState*`, `StageA`, `StageC`, `StageCard*`, `ComebackDark`, `ComebackStamp`, `DifficultyCycle`, `DifficultyTabs`, `NavMenu*`, `NavSplit*` except the hub, `NavDoorsHubPhone`, `Layout*` rounds 21 to 24 that were refined later (`LayoutToday*`, `LayoutTiers*`, `LayoutTurn*`, `LayoutFrame*`, `LayoutPair*`, `LayoutSpot*`, `LayoutCalm*` except the hub, `LayoutOpts*` except the language step), `Match*` (round 26, matching pairs, not built) and `VersusRoomB*` and `VersusRoomC*` (round 27 options B and C).

## What was built

The code in `src/` is the source of truth for what shipped; the boards show the options considered and why the shipped one looks the way it does. Later rounds refine earlier ones, so the newest round on a screen wins. Every board named in the "Built" column is on a page of the current canvas.

| Round | Built | How it carried on |
| --- | --- | --- |
| Before START (Word Strike, Gap Guard) | C · title and mode cards (`TitleStrike`, `TitleGap`) | Refined in rounds 2 to 6 |
| 2 · minimal, full screen | C1 · minimal split (`MinSplit`, `MinPhone`) | Round 3 kept the split |
| 3 · active card that expands | `StartSplit`, `StartCarousel` on a phone | The title screen today |
| 4 · inactive card | 3 · Lights off (`InactiveDark`) | |
| 5 · two fonts | C · Pixelify Sans for all game text, Jua for anything read (`TypeC`) | Now a rule in docs/standards.md |
| 6 · direction toggle | 1 · outlined, names with an arrow, one button (`ToggleOutline`) | `DirectionLabel` |
| 7 · duel screen | Mixed: C's header and input (`DuelPath`), A's feedback band (`DuelCabinet`) | Round 8 |
| 8 · where the fuse goes | 3 · burns in under the word (`DuelTimerWord`) | Round 9 |
| 9 · duel screen, final | All boards as shown, desktop and phone, both minigames | The duel today |
| 10 · ready screen | A · bare START, plus the 3 · 2 · 1 · GO! countdown (`ReadyBare`, `ReadyCount`) | |
| 11 · last answer, game over | All boards as shown | Round 12 replaced the separate stage card |
| 12 · clearing a stage | 2 · one STAGE band instead of CORRECT (`StageB`) | `FeedbackBand` |
| 13 · optional sign-in | All boards as shown | |
| 14 · linking sign-ins | B · one list of sign-in methods, LINKED or LINK (`AccountLinkList`) | |
| 15 · wordbook and the ways in | All boards; all three ways in were built | Round 16 replaced the rows |
| 16 · wordbook rows | 3 · accordion (`WordbookRowExpand`) | |
| 17 · COMEBACK | B · band, sparks off the word, the stage chunk glints (`ComebackSparks`) | |
| 18 · difficulty | A · three-way switch (`DifficultyRow`, `DifficultyPhone`) | |
| 19 · versus | A · VERSUS in the title bar (`VersusTitleBar`), waiting 2 · player cards (`VersusWaitSlots`), the versus duel (`VersusDuel`), game over 1 · in the duel frame (`VersusOverPanel`), and their phone boards | REMATCH came with #36 (rival-asked state in the boards' Tweaks) |
| 20 · navigation | Mixed: A's language step (`NavDoorsLanguage`), C's hub (`NavSplitHub`), A's area screens with the title strip and back button, no side tabs (`NavDoorsSingle`), and their phone boards | The language step, hub and Single player area today (#71); the Versus and Study areas (`NavDoorsVersus`, `NavDoorsStudy`, contents from `NavKitVersus` and `NavKitStudy`, without QUICK MATCH) came with #81 |
| — · sound button (#86) | No board: one icon button (a pixel speaker) first in the top bar's corner and at the end of the duel's and versus room's bar, in the existing icon button style | The phone top bar's corner was tightened so SIGN IN stays on one line |
| 21 to 25 · layout (#83) | Round 25's `LayoutSet` boards at phone, tablet portrait, tablet landscape and desktop: three layouts, a size step per layout, the page frame, the top bar with `< BACK` beside the title strip and the phone account button (#133); the Wordbook (`LayoutSetWordbook*`, BACK to the Study area), the Versus area (`LayoutSetVersus*`) and the Study area on the Versus area's grid (#136); the hub as three link cards (round 23, `LayoutCalmHub*`) and the language step without the tickbox (round 24, `LayoutOptsLanguage*`) (#134) | The Single player area (#135): on a desktop the side column and one card (`LayoutSet`, `LayoutSetCardDesk`), on a phone and tablet the peeking carousel under SETTINGS and its dialog (`LayoutSetSingle*`, `LayoutSetDialog*`) |
| 26 · Matching pairs (#103) | B · mixed grid (`MatchGridIdle`, `MatchGridPick` / `Right` / `Wrong` / `Clear` / `Next`, phone `MatchGridPhone*`, cards `MatchCardDesk`, `MatchCardPhone`): 12 tiles, words dark and meanings light, 4 by 3 from tablet up and 3 by 4 on a phone, arrows move and Enter picks (`MatchingPairs.tsx`) | Round 28 reworked the board: one fuse, all white tiles |
| 27 · versus waiting room (#137) | A · player-cards face-off at phone, tablet portrait, tablet landscape and desktop (`VersusRoom*` boards, `VersusRoomAPhone`, `VersusRoomATablet`, `VersusRoomATabletWide`, `VersusRoom`), with `< BACK` in place of MENU on the waiting room only (`VersusRoomABackPhone`, `VersusRoomABackDesk`) | The versus duel and game over keep their MENU bar; the "PLAYING <minigame>" line on the joined card is gone, the settings line under the code says it |
| — · Wordbook filter (#160) | B · search plus a FILTER button with a small panel of Game and Tier toggles, and small removable chips under the row (`WordbookScreen`) | Board: https://claude.ai/artifact/NUC8QeobXUWGypzeBXRrDR |
| 28 · Matching pairs rework (#103) | A · the fuse along the top (`MatchOneA*` at phone, tablet and desktop: idle, pick, right, wrong, clear, time out; source board `MatchOne`; round canvas https://claude.ai/artifact/UQa3eCKCyxxPshGbWndQJs): every tile white, one fuse for the whole board running edge to edge along the top of the board from when it is dealt, no instruction line, `< BACK` in the bar, a board is one stage (no stage bar), and a band only when a board ends (STAGE or TIME UP); pairs, tile marks and keys as built in round 26 (`MatchingPairs.tsx`, `PromptBoard.tsx`) | Boards not yet folded into the current canvas |
| 29 · language on the hub (#184) | C · the language chip leaves the top bar; the hub's logo is a quiet link to the language step (accent hover with a hand pointer and the focus ring only), which shows `< BACK` to the hub when opened from it; a first visit still lands on the step (`LangHomeC*`, `LangHomeBar*`). Round canvas: https://claude.ai/artifact/UNi4nXCUd289cBgXxZWMgo | Options A (every language as a switch on the hub) and B (a language button on the hub) were dropped; REMEMBER ON THIS DEVICE went with the chip |
| — · DAILY card (#104) | No board: built without a canvas round, to match the other hub cards (icon, name, one or two lines, chevron), as a fourth card in the accent colour with a pixel flame; the hub grid is four columns on a desktop and four rows on a phone. `/daily` is the normal duel screen. | Matt can ask for a design round |
| 30 · sentence building and review (#176) | Sentence building: design C (`Sc*` boards at desktop, tablet landscape, tablet portrait, phone and small phone, with the in-play `SbC*` boards; its `SbC*Over*` dialog was rejected): only START before the first round, the sentence built on the board over a strip of fixed height, a placed word leaving a dashed space, CHECK beside the words or centred under them on a portrait screen, the band over the strip (`SentencePlayArea.tsx`). Game over in every solo minigame: option 1, one list on the white board with START (a finished daily: `< BACK`) beside the score (`Rv1*` boards, `GameOverPanel.tsx`). Round canvas https://claude.ai/artifact/BGCj3tq2P6FHGrKELX7frV | Versus game over is unchanged. On tablet portrait the duel frame sits centred. Boards not yet folded into the current canvas |
| 29 · language on the hub (#184) | **New, open for review.** Not agreed yet. Round canvas: https://claude.ai/artifact/UNi4nXCUd289cBgXxZWMgo. The language chip leaves the top bar. C · what Matt asked for: the hub's logo becomes a quiet link to the language screen as built today (the accent colour on hover and the focus ring are its only signs), and that screen gets `< BACK` when opened from the logo; a first visit still lands on it (`LangHomeC*`, source board `LangHomeC`). The top bar without the chip (`LangHomeBar*`). A · every language as one switch on the hub and B · one language button on the hub (`LangHomeA*`, `LangHomeB*`, source board `LangHome`) were dropped | When agreed, fold the C boards and `LangHomeBar*` into the Hub and language step page and move A and B to the archive |
| 33 · Stik the stats coach (#223) | Hub: A · coach strip over the cards (`CoachHubStrip<Desk\|Phone><DemoPlayer\|Guest\|NewAccount\|LongWord\|StatsLoading>`), loading like a chat message (`CoachLoad*` boards): dots, the bubble opens, the tip types in, then its button; the box is reserved at full height (`CoachBubble.tsx`, `HubCoach.tsx`). Error pages: round 32 spot 3A, Stik dizzy above the message on the Wordbook's load-failed line, the versus room error and the new 404 page (`CoachErrorsSlot*`, `ErrorMessage.tsx`). Round canvas https://claude.ai/artifact/LutjTY3NeoZz9EsAKtGnzF | Hub options B and C were dropped; game over (#222) and Wordbook (#240) are still to build. Boards not yet folded into the current canvas |
| 31 · Stik in solo games (#221) | C · Ledge: Stik stands on the board's top edge beside the sound button, feet on the border, in every solo minigame and the daily challenge (`StikLedge<Game><Desk\|Phone><Idle\|Right\|Miss>`; round canvas https://claude.ai/artifact/TGkNfFHB3qnpMKXhehcQwX). One art pixel is a third of a heart pixel in whole pixels (1px on a phone, 2px on a desktop); a slot in the duel's bar keeps its room, so on a phone narrower than 390px SENTENCE BUILDING wraps onto two lines (`SoloScreen.tsx`, `Stik.tsx`) | Options A (`StikAvatar*`) and B (`StikBand*`) were dropped; the first build, beside the board and in the HUD row, was replaced. Boards not yet folded into the current canvas |
| 28 · public page per language (#150) | A · Hero (`LearnHeroDesk`, `LearnHeroPhone`; round canvas https://claude.ai/artifact/XTVX8wTWq1ohsoAyTABqJX): `/learn/<language>` with the shared logo bar, the language's own name big, a counts sentence and PLAY, one card per minigame with a real item, words by difficulty, up to five grammar points, a second PLAY, then credits and the other languages' pages (`LearnScreen.tsx`). Difficulty names as in the app (HARD); no Stik yet | The other options (`LearnStack*`, `LearnAttract*`) were dropped; boards not yet folded into the current canvas |
| 32 · Listening (#209) | E · replay column (`LtEWait*`, `LtEPlay*`, `LtELong*`, `LtERight*`, `LtEWrong*`, `LtESlow*` at desktop, tablet landscape, tablet portrait, phone and small phone; before START `LtReady*`, game over `LtOver*`; the Single player card `LsCardOn*`; design round 31 on its round canvas https://claude.ai/artifact/Tfi7FBbwZdGmQ1pfcNkN7g, renumbered 32 here because round 31 was Stik): a big REPLAY with the pixel speaker and the fuse under it beside the four meanings as full-height rows with number badges, the column on top at a fixed height on a portrait screen; REPLAY is yellow while the word is said, and the fuse is outlined until it has been said once; the outcome (the written word, and its meaning after a miss) takes the column's place (`ListeningPlayArea.tsx`, `ListeningFeedback.tsx`) | Options A to D and F, and the dimmed no-voice card (`LsCard*Off*`), were dropped. The E, ready, game over and card boards are on the Duel and Single player pages of the current canvas; the dropped options stay on the round canvas |
| 34 · Wordbook tidy (#289) | C · side column with the C2 PRACTISE line (`WbTidyC2Desk`, `WbTidyC2DeskFilters`, `WbTidyC2Phone`, `WbTidyC2PhoneFilters`, `WbTidyCPhoneDialog`; round canvas https://claude.ai/artifact/68jVDznpNFbhbtEiKddyZM): on a desktop and tablet landscape a left column holds the search, ORDER and every filter group as joined toggle rows, with CLEAR FILTERS under them while the list is searched or filtered; on a phone and tablet portrait one row of search and FILTER (yellow, with a count, while filters are on) opens an ORDER AND FILTERS dialog. A thin line above the list holds an underlined PRACTISE ▸ (or the BEST line) and a small Anki export icon with a tooltip; the filter chips are gone (`Filters.tsx`, `FilterFields.tsx`, `TabTools.tsx`) | Options A and B, and C with a loud or tools-row PRACTISE, were dropped; boards not yet folded into the current canvas |

When a design round is agreed and built, add its row here.

## Design rounds

Each new design round goes in its own small canvas file, not into the current or the archive canvas. That keeps every canvas quick to open and a round's options together while they are compared.

1. Create a new private canvas for the round, named for it (for example "Fluency Arcade round 28: <topic>"), and put its boards in it under names that do not clash with existing boards. Link it from the issue.
2. Agree an option with Matt on that canvas. Specs and issues link the agreed boards there.
3. Build the agreed option in `src/`, then add the round's row to "What was built".
4. Fold the agreed boards into the current canvas, on the page of their screen (copy the board files, with any bigger board they import; add a page if a new area appears). Move the round's other options, and any older board the new one replaces, to the archive canvas. Keep every board's name. Then the round canvas can go.

Nothing is deleted when boards move: a name always exists in the current canvas or the archive.

