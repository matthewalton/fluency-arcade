# Arena: a rated 1v1 across language packs

Versus (ADR 0012) races two players on the same prompts, so both must learn the same pack. Arena (#418) lets a Korean learner play a Spanish learner, with a rating that means the same in every pack. Challenge ratings (ADR 0024) put every pack's challenges on one scale, so a player can be dealt challenges near their own rating in their own pack.

**Shape.** Each player gets their own private stream of mixed challenges. Nobody races: a right answer breaks nothing, and a wrong answer or an expired fuse breaks one of your own 3 hearts. The first player out of hearts loses. One request can end both players' last challenges at once, so hearts count as broken in the order they broke: a miss when it was answered, an expired fuse at its deadline. The duel reducer has an Arena kind that still shows a hit on a right answer but leaves the rival's hearts alone. Each format starts at its solo fuse, shortened by the solo step for every heart either player has lost, so a match speeds up for both as it goes.

**Rating.** One Elo rating per account and pack (`arena_rating`), 1200 to start, K 32 for the first 20 matches and 16 after. It uses the same Elo step as challenge ratings and the Versus rating (`packages/core/src/lib/elo.ts`). A match changes both ratings once: the conditional update that ends it records the ratings after, then one batch moves `arena_rating` and writes the history. That batch is one transaction, tried twice. If it fails both times, the result stands and the error is reported, so game over can show a change that `arena_rating` never got.

**Matchmaking.** FIND OPPONENT makes a waiting `arena_match` row with only seat 1. Each searcher asks the server again every 2.5 seconds. The server takes the nearest rated waiter within the wider of the two players' windows: ±100 at first, widening by 50 every 5 seconds, longest waiting on a tie. Only waiters present on their waiting channel count, so a closed tab never pairs. A search never times out and never falls back to a bot. Seat 2 is taken with one conditional update, so two searchers can't take the same seat.

**Deal.** The server deals each seat's next challenge when the last one ends. It deals within ±150 of that player's Arena rating, falling back to the nearest challenges. About 1 in 4 comes from the account's due cards within ±300, most at risk first (ADR 0027; it was their missed items until #598). No item comes twice in a match, and no format twice in a row. Listening is dealt only when the browser says it has a voice for the pack. A Matching pairs board is 3 pairs whose answers don't clash. The board's tiles go to the browser with opaque keys, as in Versus, and the server judges each pair.

**Referee.** As in Versus, the server decides everything with conditional updates on `arena_round` (the answer, the expiry, the end) and pings the match's channel. The browser reads its own view from `/api/arena/<id>` (never the rival's prompts), and polls every 2 seconds as a fallback. Only the live site reaches Ably. Everywhere else, demos and browser tests included, use the local realtime stand-in (ADR 0022).

**Leaving.** BACK mid-match, or being gone from the channel past the grace time, loses the match and its rating change, as leaving does in Versus.

**History.** When a match ends, each account's decided rounds go into word history as a duel row (mode `arena`), round results and item stats. Its challenge ratings move against that player's Arena rating rather than 1200. A board's claimed pairs count as right, and its other pairs take the board's outcome. Rounds still open when the match ends are not kept.

**Attacks (#515).** Right answers build charge, and every 3 charge sends the rival a Rush (a 40% shorter fuse) or a Spike (a challenge 200 to 300 above their rating), picked at random by a hash of the match, seat and challenge, so every read agrees. Only what is decided at a deal is stored: each challenge keeps its rating when dealt and the attacks that landed on it. Charge, sent attacks and the incoming queue are worked out on every read from the rounds' server times: an attack is sent when the answer that filled the charge was judged, waits 5 seconds, and is cancelled by the receiver's first right answer judged in that wait that hasn't cancelled an older one. The next deal for a player applies one of each kind that has landed and isn't yet applied. Ending the match writes each player's attacks sent, cancelled and landed.

**Rematch.** Both press REMATCH; the first press that finds both marked starts a new match at the current ratings, with one conditional update on `rematch_id`, and both browsers move to it.

## Considered options

- **Race on the same challenge, as Versus does.** Rejected: the two players learn different packs, so there is no shared prompt to race on.
- **Keep Arena in the Versus tables.** Rejected: a room is one pack, one seat code and one shared stream. Arena needs two packs, two ratings and a stream per seat, and mixing them would put an `if arena` in every Versus query.
- **Break the rival's heart on a right answer.** Rejected: the faster typist in an easier pack would win. With only your own mistakes counting, each player is tested against challenges at their own level.
- **Pair through a queue table or a worker.** Rejected: one waiting row per searcher and conditional updates need no extra service, and the searchers' own retries drive the widening window.
- **Fall back to a CPU rival after a timeout.** Rejected by the spec: an Arena rating should only move against real players.
