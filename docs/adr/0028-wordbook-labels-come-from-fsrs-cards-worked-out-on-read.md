# Wordbook labels come from FSRS cards, worked out on read in one function

#590, 2026-12-08. The Wordbook's MISSED and BEST tabs split an account's items by two unrelated rules (missed at least once; answered often enough and accurate), so one item sat in both or neither, and neither said what to do next. Spaced repetition (ADR 0027) already knows where each card stands, so the Wordbook groups every item by one **label** from its cards.

**The rules.** One pure function, `itemLabel` in `packages/core/src/features/wordbook/itemLabel.ts`, takes an item's cards (from `cardOf`, one per prompt kind it was answered in outside Typing race) and its answer count, and returns its label and the facts its WHY line reads, checked in order:

- **DUE**: any card is due (recall chance under 90%, or its last answer was a miss). An item due through one card is DUE, as the draw works in any due card.
- **NEW**: otherwise, fewer than 3 answers in all.
- **SOLID**: otherwise, every card's stability is 21 days or more, the point at which Anki calls a card mature.
- **LEARNING**: everything else.

The thresholds live in `WORDBOOK` in `packages/core/src/config/game.ts`. Nothing else re-implements them or calls `ts-fsrs`; the web reads labels through `labelItems` and `groupByLabel` in `wordbookLabels.ts` next to it, and the mobile app (#600) uses the same.

**Where.** On the server, on read, from `round_result` (the same read the draw makes, `readAnswerRows`), joined to item stats for the rows' numbers: no table, column or migration. The page reads it once per render; each group is cut to its shown rows unless the search or a filter is on, when every item is sent and the browser filters it.

**Unchanged.** Item stats, the draw (ADR 0027), the mobile app's MISSED and BEST tabs and their routes (until #600), PRACTISE MISSED WORDS and Stik's weekly summary (until #599).

## Considered options

- **Store each item's label.** Rejected for now: like card state (ADR 0027), it would need a migration and could drift from the log.
- **Label an item by its worst card's own label** (one card SOLID, another NEW, the item mixed). Rejected: one label per item reads simply, and DUE first matches what the draw works in.
- **Keep MISSED and BEST beside the labels.** Rejected (Matt): every stat counts from the labels.
