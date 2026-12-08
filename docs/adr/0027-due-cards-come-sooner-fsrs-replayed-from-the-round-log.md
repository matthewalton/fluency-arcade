# Due cards come sooner: FSRS replayed from the round log

Supersedes the draw-order part of ADR 0010 (#598, 2026-12-07). "Last missed" brought a word back after one miss and then forgot about it: a word answered right once weeks ago never came early again, however close the player was to forgetting it. Spaced repetition brings each word back just before it would be forgotten.

**Cards.** As in Anki, an account has one **card** per item and prompt kind it has answered the item in. Listening counts under Korean to English, Gap Guard and Matching pairs as recorded; `typing` never makes a card.

**Working out a card.** One pure function, `cardOf` in `packages/core/src/game/fsrs/cardOf.ts`, replays a card's answers from the round log, oldest first, through FSRS (`ts-fsrs` 5, FSRS-6, the version Anki uses), with its default parameters and 90% desired retention. A right answer is Good; a wrong or too slow one is Again (speed already counts through too slow, so there is no Hard or Easy). Every answer is a review at its own time, same-day ones included. It returns the card's **recall chance** now, its stability, its due time and its last outcome. Nothing else calls `ts-fsrs` or re-implements it; the Wordbook's labels (#590) and the due forecast (#603) build on it.

**Due.** A card is **due** when its recall chance is under 90% or its last answer was a miss. The second part keeps "missed words come back soon": a word missed this morning still comes early this afternoon, while FSRS's own learning step would wait only minutes.

**Draw order.** Wherever an account's missed items were worked in early, its due cards are instead, with ADR 0010's rules: one in each block of three rounds at a random place, no repeats, difficulty still applies, a Word Strike card is due if any word on it is. That is every solo duel on the web, the Gauntlet, and Arena's 1-in-4 personal share (ADR 0026). Due cards come lowest recall chance first (a missed card counts as lowest), ties by most recently missed, then item id, so a short duel reaches the most at-risk words first. Play again reads the due cards again once the last duel is in word history. The mobile app's solo duels do the same for an account (#610), reading the due cards through `GET /api/packs/[packId]/due` and the comebacks' missed lists through `GET /api/packs/[packId]/missed`.

**Where it is worked out.** On the server, on read, from `round_result` (indexed on account, pack and item): no table, column or migration. Storing card state is a later choice if the read gets slow.

**Unchanged.** Guests (plain shuffle), Versus and the daily challenge (shared deals), scoring, comebacks (still the last-missed list), practice duels (missed items until #599), Typing race (its `typing` answers make no cards, so it keeps working in missed items), the Wordbook (until #590, which groups it by labels from these cards, ADR 0028) and item stats.

## Considered options

- **Write the FSRS maths ourselves.** Rejected (Matt): `ts-fsrs` is MIT, maintained by the FSRS authors, and has no dependencies.
- **`ts-fsrs` 6.** Not now: its default scheduler is built asynchronously, which would make every card read async, and its default model is FSRS-7, which Anki doesn't use yet.
- **Store card state in a table.** Left for later (Matt): replaying the log needs no migration and can't drift from it.
- **Hard and Easy ratings, or tuning FSRS per account.** Out of scope: answers are strictly right or wrong (ADR 0004), and Anki's optimiser needs far more reviews than most accounts have.
