# Challenges are rated with Elo, seeded from tiers

Arena (#418) will match players across language packs, so a hard Korean word has to count the same as a hard Spanish word. Tiers (ADR 0009) only say 1, 2 or 3, set by hand from each pack's own source, and say nothing about how players really do. So every **challenge** (an item and prompt kind, the key item stats already use) gets a **challenge rating** per pack, the way chess sites rate puzzles: the challenge "plays" each player who answers it.

**Seed.** A challenge with no stored row reads its seed, a pure function of the pack and item: the item's tier, with the pack's tiers spread evenly from 800 (easiest) to 1600 (hardest), so a pack of three tiers seeds 800, 1200 and 1600 (a pack of one tier seeds 1200). Retired items count towards the spread, so retiring content never moves a seed.

**Update.** Every round that goes into word history (solo duels, practice, the daily challenge, Gauntlet, and account seats' versus rounds) is one Elo game: a right answer is a loss for the challenge, a miss (wrong or too slow) a win. The player's side is 1200, except in an Arena match, where it is the player's Arena rating for the pack (ADR 0026). K is 32 for a challenge's first 20 answers, 16 up to 100, then 8, so a new challenge finds its level fast and a settled one stays steady. Ratings are clamped to 400 to 2400 and stored as whole numbers.

**Where.** The `challenge_rating` table (pack, item, prompt kind; rating, answers, updated_at) belongs to no account. Each round's step is one `insert … on conflict do update` doing the sum in SQL, with no read first, in the same batch (one transaction) as the round log and item stats it comes from, so a duel sent twice moves nothing twice. A challenge asked twice in one duel takes two steps, in order. The same step in TypeScript (`src/features/arena/challengeRating.ts`) computes the first answer from the seed and is unit-tested; the SQL repeats it on the stored rating. `challengeRatings(packId)` reads every askable challenge of a pack, stored or seeded, for Arena's deal; there is no route and no UI.

## Considered options

- **Rate per item, across prompt kinds.** Rejected: a word asked target-to-base and base-to-target differ in difficulty, and item stats already split them.
- **Glicko-2.** Rejected: a new dependency (or a hand-rolled one) for rating deviation the game doesn't need at this size. A falling K gives most of the same effect.
- **Backfill from the round log.** Rejected for now: a one-off script for little gain; the seeds are sensible until answers build up.
- **Read the rating, step it in TypeScript, write it back.** Rejected: two round trips per round, and two duels landing together would lose a step. The upsert does it in one statement.
- **Rate from guests' rounds too.** Rejected: guests keep no word history (ADR 0008), and the server only sees rounds that go into it.
