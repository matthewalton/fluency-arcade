# Only accounts keep progress, recorded as duels, rounds and item stats

Supersedes the guest data part of ADR 0006. Guests keep nothing: no best scores and no word history in the browser, and no guest merge on sign-in. A guest has no best score at all, not even for the page: the game shows none and never calls a score a new best, and the game-over screen tells them to sign in to track history. Keeping two stores (browser and account) and merging them cost more than it gave; guests can still play everything.

For accounts, three tables hold progress, keyed by pack id and item id (pack content itself stays in the repo, ADR 0007):

- **duel**: one row per finished or abandoned duel (minigame, direction, score, stage reached, start and end).
- **round_result**: the **round log**, append-only, one row per round: the item tested, the prompt that asked it, the prompt kind (to target, to base, gap), the outcome, what the player gave and how long they took.
- **item_stat**: **item stats**, running totals per item and prompt kind (right, wrong, timeouts, right answers in a row, last outcome, first seen, last seen, last missed). They can be rebuilt from the round log.

Each duel is sent in one write, at game over or when the player leaves it, so the three tables change in one transaction. Rounds from a tab closed mid-duel are lost.

## Why log every round now

The word history page and the "past miss" effect only need item stats. The round log is kept from the start because history that wasn't recorded can't be filled in later, and accuracy over time, answer speed, a weakness score and spaced repetition are all built from it.


## Update: account data comes with the page (#248)

An account's best scores, daily streak and missed items are read on the server with each page and cached in the browser's router only (`"use cache: private"`, ADR 0018), never in `localStorage`. A guest's pages read nothing: no session cookie, the same features.

## Update: versus rounds count, written by the server (#425)

Rounds played in a versus room count in each account seat's word history. The server writes them as each write on a round lands (an answer, a pair on a board, a Typing race's finished words, the deadline), never the browser, because a room's rounds are deleted on a rematch and the server already judges them; each conditional write lands once, so each round is recorded once. Each match is one `duel` row per account, scored 0 so versus never counts as a best score. `duel` carries a `mode` (`solo`, `versus`, `bot`; rows from before are `solo`), so the round log can tell them apart. A guest seat keeps nothing.

## Update: the mobile app has no guests (#659)

The mobile app requires signing in before play: a signed-out player sees only the sign-in screen, with no way back to guest play, so the app has no guest paths at all (no muted cards, no sign-in tip or row, no reads or saves skipped for a guest). A guest who keeps nothing gets little from an app, while an account's Wordbook, stats and spaced repetition follow it across devices. The app gates its screens with Expo Router's protected routes on Better Auth's session, so signing out, or a session that expires, lands on sign-in with the signed-in screens gone from the back stack. The web keeps guest play as above.
