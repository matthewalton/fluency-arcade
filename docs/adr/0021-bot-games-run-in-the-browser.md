# Bot games run in the browser, not in a room

Superseded (2026-12-06, #525): bot games were removed. Versus games are so short that a bot game played as single player, only worse, so Versus is people only and solo is the place to play alone. Rows already saved with mode `bot` stay and still read.

A **bot game** (#419) is a versus-style match against a **bot**. It is a single-player game in the browser, not a versus room: no server referee, no Ably channel, no database row, nothing recorded. The browser deals the rounds with versus's own dealing (`dealDraw` and `roomRound` in `versusRounds.ts`, at the bot's level), runs the duel through the duel reducer's versus flag (ADR 0002, 0012) and the shared round clock, and a bot controller (`useBotDuel`) plays the bot's part where the server's snapshots would come in. The versus duel screen, band and game over are reused; the room's server code is not.

**Why no server is needed.** Versus goes through the server because two browsers must agree on who answered first, and neither may be trusted to say so (ADR 0012). A bot game has one player: nothing is shared with anyone, and nothing it does is kept (no versus record, no best score, no word history), so there is no one to cheat against and nothing to protect. A server would only add latency, cost and failure modes.

**How the bot plays.** Each round the bot draws, from a seeded random source (seed shown nowhere), when in the round's fuse it gives its final answer, whether that answer is right, and in Word Strike how many pretend guesses it types first (`planBotRound`). Its numbers live in one table, `BOTS` in `src/config/game.ts`, so they can be tuned without touching the controller. A wrong answer is a real wrong option (Gap Guard, Multiple choice, Listening), its sentence with two neighbouring words swapped (Sentence building), or another word of the round's tier that the pack's matching wouldn't accept (Word Strike). Pretend guesses are only in Word Strike: in a pick game naming an option would point at, or rule out, the answer. Listening's bot clock starts once the word has been said, as the player's fuse does.

**Accounts and guests** play bot games the same way, and neither keeps anything from one. Counting bot games in the versus record and word history from versus and bot games are separate decisions (#425).

## Considered options

- **A room with a server-side bot** (the bot as PLAYER 2, answering through `versusAnswer`). Rejected: it needs the database, Ably and the referee for a game only one person plays, and the bot's timing would suffer from polling.
- **One choice of bot plus a difficulty.** Rejected: the bot's level sets the word tiers, so BOT mode has one choice.
