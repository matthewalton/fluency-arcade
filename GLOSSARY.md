# Fluency Arcade

Fluency Arcade (`GAME_NAME` in `packages/core/src/config/game.ts`; the repo and code keep the old name, Word Duel) is a pixel-art vocabulary game in which the player fights a rival by answering prompts in a language they are learning.

## The duel

**Duel**:
One game from START to game over, made of rounds against a single rival.
_Avoid_: Match, session

**Ready screen**:
The duel board before the first round: hearts and score are shown, the prompt is hidden, and a START button sits in the middle. Shown when a duel is opened from the Single player area; play again after game over skips it.
_Avoid_: Lobby, start screen

**Countdown**:
The 3, 2, 1, GO! after START and before the first round. It runs once per duel, not after a stage clear.

**Rival**:
The opponent whose hearts the player breaks. In solo play the rival is the CPU, and its hearts are drawn as stage progress rather than as hearts; in versus it is the other player, whose hearts are drawn as hearts.
_Avoid_: Enemy, opponent, mascot

**Stik**:
The joystick character (a red ball head with a visor face on a teal base). In solo games Stik stands on the board's top edge beside the sound button: idling during a round, cheering when the rival's heart breaks and wincing when the player's does. At game over Stik leaves the ledge for the coach row. Elsewhere Stik is the stats coach, and appears only where it coaches (see Coach) and above the message on error pages. Never the rival.
_Avoid_: Mascot, avatar

**Coach**:
Stik's speech bubble holding one tip worked out from the player's stats (on the hub, for example "You've missed 이기다 4 times this week."; at game over and on the daily result, one tip about the game just played, such as "이기다 tripped you up again.") and at most one button into what the tip suggests. It loads like a chat message: dots, the bubble opens, the tip types in, then the button.
_Avoid_: Hint, advice, mascot message

**Heart**:
One unit of life in a heart row. A right answer breaks one of the rival's hearts; a wrong answer or timeout breaks one of the player's.
_Avoid_: Life, HP

**Stage progress**:
How many right answers are left before the next stage, drawn in solo play as a thin bar of chunks under the header. Each chunk is one of the CPU rival's hearts.
_Avoid_: Level bar, XP

**Round**:
One prompt and its outcome.
_Avoid_: Question, turn

**Outcome**:
The result of a round, expressed as whose heart broke and why (correct, wrong or timeout).

**Fuse**:
The time limit on a round, shown as a shrinking bar. Each minigame has its own, fitted to how long its rounds take to answer (Sentence building's is the longest, Multiple choice's the shortest): a solo duel starts at its game's fuse and loses a second each stage down to the game's floor; a Gauntlet round takes its game's fuse for the ladder's step (Easy, Normal, Difficult), still shortening slowly through Difficult down to the same floor; versus keeps one fuse for every game (ADR 0012). The values are one table, `FUSE` in `packages/core/src/config/game.ts`. A code term only: interface text never says "fuse", it says time.
_Avoid_: Timer, countdown (the countdown is the 3, 2, 1 before the first round)

**Stage**:
A level of the duel. Clearing all of the rival's hearts advances the stage and shortens the fuse.
_Avoid_: Level, wave (a wave is Wordbies')

**Combo**:
The number of right answers in a row; it multiplies points up to a cap.

**Difficulty**:
Easy, Normal or Hard, picked in the Single player area (in the side column on a desktop, in the settings dialog on a phone or tablet; ↑ ↓ change it too); one setting shared by every minigame, remembered in this browser, and also picked in the Versus area and the room settings dialog, which change the same setting. It decides which tiers the duel draws items from: Easy tier 1, Normal tiers 1–2, Hard every tier. A gap sentence counts as the tier of the item it tests. It does not change the fuse.
_Avoid_: Level (a stage is a level of the duel), mode
_Avoid_: Streak

**Sound effects**:
The duel's short chiptune sounds (the countdown beeps, a right answer, a heart breaking, the last ticks of the fuse, a stage clear, a comeback, winning or losing, and in versus the rival joining and the rival striking first), synthesised in code when they play (the mobile app plays files rendered from the same notes). On by default, switched by the sound button and remembered in this browser or on the device. No music. The shared controls' quieter UI sounds are a separate term.
_Avoid_: SFX, audio, music

**UI sounds**:
The click, toggle, open and close sounds of the shared controls: a button press or menu pick clicks, switching a toggle group or tab toggles, and a dialog opening or closing plays open or close. Shorter and quieter than every sound effect; switched by the sound button.
_Avoid_: SFX, button sounds

**Sound button**:
The speaker button that turns sound effects and UI sounds on or off: in the top bar's corner from tablet up, and at the end of every game bar (the duel's, the versus room's), drawn there as a frameless lilac glyph. On a phone the top bar has none: the account menu's SOUND row switches the same setting.
_Avoid_: Mute button, volume

**Best score**:
The highest score reached, kept per language pack and per minigame. Only an account has one; a guest has no best score, even for the page.
_Avoid_: High score

## Versus

**Versus**:
Two players racing each other on the same Word Strike, Gap Guard, Multiple choice, Sentence building, Matching pairs, Typing race or Listening prompts in a private room. The first right answer (or pick) the server receives breaks the other player's heart; a wrong one locks that player out of the round, and if nobody is right in time no heart breaks. Matching pairs is raced on one shared board instead, and Typing race as one 60-second race (see **Room**). The last player with hearts wins; a Typing race match goes to more words right, and a tie is a **draw**, which the versus record counts as neither won nor lost. Guests and accounts both play; only an account keeps a versus record, and its rounds count in its word history as solo's do (ADR 0008, ADR 0012).
_Avoid_: PvP, online mode (Multiplayer is the page that holds Versus and Arena)

**Single player doors page**:
The page at `/single-player`, opened from the hub's SINGLE PLAYER card, guests and accounts alike: two doors, WORDBIES (a graveyard window with Stik and a walking Wordbie, an account's BEST in the current pack, PLAY, to Wordbies) and MINIGAMES (CHOOSE, to the Single player area), and BACK to the hub, as Escape does. BACK in the Single player area comes here.
_Avoid_: Single player menu, solo lobby

**Wordbies**:
The solo action minigame at `/wordbies` (design round 53, option A, Graveyard at night): Wordbies walk in from the right of a pixel graveyard towards Stik, each carrying a Word Strike word on a paper tag, several on screen at once, and the player types one answer under the scene and presses Enter. From half its walk a Wordbie's tag fills in its answer under the prompt, one letter (grapheme) at a time and evenly, a `_` for each letter still hidden, never the whole word (#663). An answer Word Strike would accept for a Wordbie on screen knocks it out for 1 point, or 0 (`+0`) once its tag shows a letter (the closest to Stik when several would take it); one that matches none shakes the input and locks it for half a second, costing nothing. A Wordbie that reaches Stik breaks one of the player's 3 hearts and stays there 1.5 s with its answer on a red tag, and the run ends at none. Endless **waves**; the tab being hidden pauses the run. It uses the Single player area's difficulty and Word Strike's direction, and two Wordbies on screen never share an answer. Game over shows the score, the wave reached, an account's NEW BEST GOT THROUGH (the words that reached Stik, with their answers, each beside a miss mark) and, folded until opened, KNOCKED OUT (the words knocked out this run, hidden when there are none). A word tag close to a neighbour's sits one tag height above it, up to two steps, never above the scene. An account keeps its best per pack under `wordbies`, and its word history as Word Strike rounds: a knockout right, a Wordbie that reached Stik too slow; wrong answers and Wordbies still walking at the end aren't recorded. No practice duel, daily, Gauntlet, versus or leaderboard.
_Avoid_: Zombie mode, monsters

**Wordbie**:
One word monster in Wordbies, carrying one item's prompt.
_Avoid_: Zombie, enemy, monster

**Wave**:
One batch of Wordbies in a Wordbies run (a duel has stages instead). Each wave sends more Wordbies than the last, walking faster and setting off closer together, down to a floor (`WORDBIES` in `packages/core/src/config/game.ts`); when the last one of a wave is gone, the WAVE band names the next and it sets off.
_Avoid_: Stage, level, round

**Multiplayer page**:
The page at `/multiplayer`, opened from the hub's MULTIPLAYER card ("Versus · Arena", accounts only): two doors, VERSUS (ROOMS, to the Versus area) and ARENA (FIND OPPONENT, with the account's Arena rating for the current pack), and BACK to the hub. BACK in the Versus area and on the Arena search comes here.
_Avoid_: Multiplayer area, lobby

**Arena**:
A rated 1v1 between two accounts, each in their own language pack: FIND OPPONENT pairs players of any pack by Arena rating, and each gets their own stream of mixed challenges (Word Strike, Gap Guard, Multiple choice, Listening when the browser has a voice for the pack, Sentence building of 3 to 6 words, and a 3-pair Matching pairs board), dealt near their own rating. Nobody races: a right answer breaks nothing, a wrong answer or an expired fuse breaks one of your own 3 hearts, and the first player out of hearts loses. Each format starts at its solo fuse, shortened by the solo step for every heart either player has lost. The server deals and judges both streams; each player sees the other only on the rival strip: name, pack flag, native language name, hearts and rating (ADR 0026).
_Avoid_: Ranked versus, ladder, cross-language versus

**Arena match**:
One Arena game, from the pairing to game over: WIN or LOSE, the rating change, the words that cost hearts (HIT HARDEST), REMATCH (a new match once both press it) and FIND ANOTHER. Leaving or being gone before it ends loses it, with its rating change. Kept in the `arena_match` table; its rounds go into each account's word history.
_Avoid_: Room (that is Versus), duel, game

**Arena rating**:
An account's Elo rating in one language pack, for Arena: 1200 to start, moved by each Arena match it finishes, K 32 for its first 20 matches, then 16. Matchmaking looks within ±100 of it at first, widening by 50 every 5 seconds and never giving up; each challenge is dealt within ±150 of it (about 1 in 4 from the account's due cards, most at risk first, within ±300), and its rounds move the challenge ratings against it. Kept in the `arena_rating` table.
_Avoid_: Elo, MMR, rank, versus rating

**Charge**:
In an Arena match, what right answers build toward an attack: 1 for each right answer, and 1 more when the challenge was rated at least 100 above the player's Arena rating or answered within half its fuse (at most 2 an answer). Every 3 charge sends one attack and spends 3; a miss (wrong or too slow) empties it. Shown as three cells: CHARGE in your HUD, a column on the rival strip.
_Avoid_: energy, meter, power

**Attack**:
What a full charge sends the rival in an Arena match (#515): a Rush or a Spike, picked at random. It waits in the rival's incoming queue, then lands on the next challenge dealt to them. The server decides every attack from the match's rounds (ADR 0026); the match record counts each player's attacks sent, cancelled and landed.
_Avoid_: garbage, power-up, weapon

**Rush**:
An attack that gives the rival's next challenge a fuse 40% shorter.

**Spike**:
An attack that deals the rival's next challenge 200 to 300 above their Arena rating (or the nearest the pack has).

**Incoming queue**:
The bar beside your challenge in an Arena match that holds the attacks the rival sent you, each in the slot of its seconds left: an attack waits 5 seconds there, and each right answer of yours meanwhile knocks off the oldest. One still there after 5 seconds lands: a Rush and a Spike landed together stack, two of one kind apply one challenge after the other. A landed attack reddens and cracks your frame for that challenge.
_Avoid_: garbage queue, pending attacks

**Room**:
Where one versus duel is played: two seats, PLAYER 1 who made it and PLAYER 2 who joined, with the maker's language pack, minigame, difficulty and (for Word Strike) direction, or (for Typing race) text, WORDS or SENTENCES. A Multiple choice room picks each round's way round itself, the same for both players. A Sentence building room gives both players the same tiles in the same place. A Matching pairs room deals one **board** a round, the same tiles in the same places for both, and both race on that one shared board under its one fuse: a right pair is **claimed** by whoever's pair the server receives first, and its two tiles take a muted shade of that player's colour (the rival's with a dashed border) and are blocked for both; a wrong pair shakes and locks that player off the board for 2 seconds, with no heart broken. The board ends as soon as a player has 4 of its 6 pairs, when all 6 are claimed, or when its fuse runs out; the player with more pairs takes it and the other loses a heart, and equal pairs is a draw that breaks no heart. A Typing race room plays one race per match, with no hearts: the server deals one text, the same for both, starts both clocks together after the countdown and ends the race at 0:00. Each player's finished words go to the server, which judges every one against the dealt text with solo's exact rule and tells both players; each sees the rival's words right, a progress lane and a mark in the text where the rival has reached, moving word by word. A Listening room gives each round a fixed lead for the word to be said before its fuse runs. A RANDOM room has ticked games (at least two) instead of one minigame, and draws a new game from those that can deal for each match: the first when the room is made, the next as soon as a match ends, never the one just played. PLAYER 1 may CHANGE the minigame, difficulty, direction and text in the room settings dialog until PLAYER 2 joins, and again at game over while both players are in; each change deals the room's draw again. The language pack never changes. A room nobody joins expires after 30 minutes. Each account seat's rounds count in its word history, written by the server as each round's answers land: right or wrong for its own answer, too slow when nobody took the round and it never answered, nothing when the rival took it first; on a board each pair it made, on a race each piece of text it finished. A guest seat keeps nothing.
_Avoid_: Lobby, match, game

**Rematch**:
The next versus duel in the same room, with the room's settings as the NEXT line at game over shows them, started from REMATCH once both players have pressed it (a settings change cancels both presses): fresh hearts, a fresh shuffle and the countdown again. In a RANDOM room it plays the game drawn when the last match ended, which the NEXT line shows. A room closes when both players have left it, or 10 minutes after its last duel ended.
_Avoid_: Play again (that is solo), replay

**Leaving**:
A player leaves a room by pressing BACK, or by being gone (tab closed, connection lost) for 15 seconds. Leaving before a versus duel is won loses it: the other player sees "Rival left: you win". A player who has left can't come back to the room.
_Avoid_: Quitting, forfeiting, disconnecting

**Versus record**:
An account's versus duels, read from the Versus area's FULL RECORD: played, won, lost (and win rate from 5 played), its rating in the current language pack, head-to-head against each rival account, and the 10 most recent. A rival who leaves loses; duels against guests count in the totals only. Only duels won after it shipped are in it. Interface text says "match" here, as in "Recent matches".
_Avoid_: Stats, versus history, ladder

**Open room**:
A room made by FIND OPPONENT, waiting for a stranger learning the same language pack: PLAYER 1 waits with FINDING AN OPPONENT… and CANCEL instead of the room code, and can't CHANGE its settings. The next player to press FIND OPPONENT in that pack takes PLAYER 2 (one with the same game and difficulty first, oldest first), and from then on it is an ordinary room whose code is never shown. Two players who each made an open room are put in the older one within about 10 seconds. An open room nobody joins expires as any room does, with "Nobody turned up" and SEARCH AGAIN.
_Avoid_: Lobby, queue

**Rating**:
An account's Versus skill in one language pack, as an Elo number (ADR 0012): 1200 before its first rated match, then moved by each one (K 32 for the first 20, then 16). FIND OPPONENT tries the open room whose maker's rating is closest first, and the versus record shows it as RATING 1214. Not the same as a challenge rating, which is an item's.
_Avoid_: Elo, MMR, rank, score

**Rated match**:
A versus match in a room FIND OPPONENT made, rematches included: only these move a rating. Matches in a room made by CREATE ROOM or joined by code never do.
_Avoid_: Ranked match

**Room code**:
The four letters that name a room, from consonants that can't be misread (no I, O, L, Y or vowels, so they never spell a word). Typed into the Versus area, or opened as the link `/versus/<code>`.
_Avoid_: Room ID, PIN, invite code

**Local realtime stand-in**:
What carries versus snapshots and presence everywhere but the live site (development, demos, previews and E2E tests): channels and presence kept in the app server's memory and sent to the browser as Server-Sent Events, in place of Ably. Only the production deployment reaches Ably, since every client id that connects counts against its monthly active users (ADR 0022).
_Avoid_: Mock Ably, fake Ably, Ably emulator

## Content

**Language pack**:
A self-contained set of data for one target language learned from one base language: words, gap sentences, fonts, feedback phrases and matching settings.
_Avoid_: Language, course, deck

**Language step**:
The screen for choosing a language: WHAT ARE YOU LEARNING?, one tile per language pack and CONTINUE, which remembers the language on this device and opens the hub. It is the first screen at `/` until a language is chosen, and the only place to choose another one: the hub's logo links to it (`/language`, with `< BACK` to the hub). There is no language chip in the top bar.
_Avoid_: Onboarding, language picker, language chip, language switcher

**Target language**:
The language being learned.
_Avoid_: Foreign language, L2

**Base language**:
The language the player already knows, used for translations and answers in the reverse direction.
_Avoid_: Native language, L1

**Interface language**:
The language the game's own text (buttons, titles, the coach, dates) is shown in. English only for now, on every page: every listed pack is learned from English, so there is no choice of it (ADR 0023). In code it is next-intl's **locale**; say interface language everywhere else.
_Avoid_: UI language, app language

**Direction**:
Which way a Word Strike round is translated: base → target or target → base.

**Item**:
One thing the player learns in a language pack: a word, or a grammar point such as the object particle 을/를. Word history is kept per item, whichever minigame asked it.
_Avoid_: Card, entry, vocab

**Reading**:
How a word written in characters learners may not read yet is pronounced: the kana under a Japanese word's kanji (食べる, たべる), the pinyin under a Chinese word (猫, māo). Shown in small text under the word wherever it appears. A reading in the script learners type (kana) is accepted as an answer like the written form; pinyin isn't, since Chinese is typed as characters. Words already written in that script have none.
_Avoid_: Furigana, romanisation, pronunciation

**Tier**:
How hard an item is, from 1 (easiest) to 3, set in the language pack: a word's comes from its grade or frequency band in the source list, a grammar point's is set by hand in the order a course teaches it. A right answer is worth more points the higher its item's tier.
_Avoid_: Grade (that is the source list's word for it), level

**Prompt**:
One way of asking about an item, which the player must answer: a word to translate or a gap sentence. Each prompt tests exactly one item.
_Avoid_: Card, question

**Prompt kind**:
How a prompt asks about its item: translate to the target language, translate to the base language, fill a gap, pair it on a board (Matching pairs), or type it as shown (Typing race's `typing` kind, kept apart so copying shown text never counts as a recall miss in another game's stats). An item's stats are kept separately for each prompt kind.
_Avoid_: Mode (that word is avoided for minigames), skill

**Accepted answer**:
Any answer that counts as right for a prompt. Matching is strictly right or wrong.
_Avoid_: Correct answer (when more than one form is valid)

**Feedback band**:
The strip shown over the bottom of the prompt after an outcome: one short label and one target-language word (the feedback phrase or the answer).
_Avoid_: Toast, message bar

**Stage band**:
The feedback band shown instead of CORRECT on the right answer that clears a stage: STAGE and the new stage number, with the pack's stage-clear phrase.

**Comeback**:
A right answer, by an account, to an item whose last outcome in this prompt kind was a miss before the duel began. It shows the comeback band in place of CORRECT (the stage band still wins), sparks burst off the prompt and the breaking stage chunk glints. Each item makes one comeback per duel; guests never see one.
_Avoid_: Redemption, revenge, fixed

**Missed item**:
An item whose last outcome in a prompt kind, for an account, was a miss (wrong or too slow). Comebacks, practice duels and Typing race's draw order use it; every other draw order works in due cards instead, and a missed card is always due (ADR 0010, ADR 0027).
_Avoid_: Weak word, mistake

**Card**:
One item in one prompt kind an account has answered it in, as in Anki: Korean to English and English to Korean are separate cards, and Gap Guard and Matching pairs answers make their own (listening counts under Korean to English). `typing` answers never make a card. Its state is worked out on read by replaying its answers from the round log through FSRS (`cardOf` in `packages/core/src/game/fsrs/cardOf.ts`); nothing is stored (ADR 0027).
_Avoid_: Flashcard, review item

**Recall chance**:
How likely, from 0 to 1, an account is to remember a card now, from FSRS. FSRS also gives the card's stability: how many days the memory lasts.
_Avoid_: Retrievability, strength

**Due**:
A card whose recall chance is under 90%, or whose last answer was a miss. An account's due cards are worked in early in its solo duels, about one round in three, lowest recall chance first (a missed card counts as lowest), and make up Arena's 1-in-4 personal share (ADR 0027).
_Avoid_: Overdue, scheduled

**Due tomorrow**:
An item not DUE now whose soonest card FSRS schedules within the next 24 hours (no time zones). PROGRESS shows how many under its DUE count as "+12 TOMORROW", and FOCUS TODAY's PRACTISE shows how many are DUE now as "PRACTISE 14 DUE" over "+4 TOMORROW"; both follow the Wordbook's search and filters and are left out at 0 (#603).
_Avoid_: Upcoming, due soon

**FSRS**:
Free Spaced Repetition Scheduler, the algorithm Anki uses, through the `ts-fsrs` library with its default parameters and 90% desired retention: a right answer is Good, a miss is Again, and every answer is a review (ADR 0027).

**Comeback band**:
The feedback band shown on a comeback: COMEBACK and the pack's comeback phrase.

**Practice duel**:
A duel, for an account, that asks only the items it is handed, any tier: the **due today** items, started from PRACTISE N DUE in FOCUS TODAY on the Wordbook, or its missed items for one prompt kind, started from PRACTISE MISSED WORDS in Stik's hub tip (a prompt kind there needs at least 5). Its rounds go into word history, but it never keeps a best score; the HUD and game over show PRACTICE instead. Play again leaves out the items answered right since (ADR 0010).
_Avoid_: Training, review mode, missed mode

**Due today**:
The first part of FOCUS TODAY, at the top of the Wordbook (round 56, option F): one wide button, PRACTISE 14 DUE, with ABOUT 6 MIN · +4 TOMORROW under it, both counts following the Wordbook's search and filters (+N TOMORROW left out at 0). It starts a **practice duel** over the DUE items, lowest recall chance first, at most 20, in the way most of them were last missed in, keeping only items that way can ask. ABOUT N MIN is the items it asks times the account's average time for a right answer in the last 30 days (Typing race aside; 5 s with none), rounded up, at least 1. With fewer than 5 items to ask it is a disabled block saying "Nothing due right now." or "3 due, practice needs 5.". With nothing answered, FOCUS TODAY says there is nothing to practise yet and offers PLAY. The mobile app keeps its older board, with focus items and the account's weak spot, until #691.
_Avoid_: Focus items, review list

**Trouble words**:
The second part of FOCUS TODAY: up to 5 items the account keeps missing over all time, every game and tier (they ignore the search and filters): 4 or more answers outside Typing race with half or fewer right, the worst share right first, then the latest miss. Each row shows the target word, its main meaning and "2 OF 9 RIGHT", with "MISSED THE LAST 3" when its latest 2 or more answers were misses. None yet: "No trouble words yet. Words you keep missing show up here."
_Avoid_: Weak words, problem words

**Daily challenge**:
A duel, for an account, over a fixed set of 10 Word Strike items per language pack (Normal tiers, target to base), the same for every player on a UTC day and in the same order. It has no hearts of the player's: every run is one go at all 10 items, a miss (wrong or out of time) marks that item's square red and the run carries on, and it always ends on DAILY DONE with the streak, never GAME OVER. It counts as done once all 10 have been asked; leaving before the last item doesn't count, and the day can be started again. Its rounds go into word history, but it never keeps a best score; the HUD shows DAILY and 10 squares, one per item, in place of the stage bar. Started from the DAILY card on the hub; guests see the card muted, with "Sign in to play", and it opens nothing.
_Avoid_: Daily duel, daily quiz

**Streak**:
The run of consecutive UTC days an account has completed the daily challenge in one language pack, kept per pack in the `daily_streak` table. Completing the day after the last one adds 1, a missed day starts again at 1, and a second completion the same day changes nothing.
_Avoid_: Daily count

**Review list**:
The rounds the player lost in a duel, each with its accepted answer and what they gave (or "too slow"), shown at game over as one list on the board, under the score and START (versus has its own game over and no list). Kept in memory for the duel only.
_Avoid_: Missed-words list, mistakes

**Feedback phrase**:
A short target-language exclamation shown by effects, so feedback also teaches.

## Minigames

**Minigame**:
A way of producing rounds and taking answers that shares the duel's hearts, scoring and effects.
_Avoid_: Mode, game type

**Word Strike**:
The minigame in which the player types the translation of a word.

**Hub**:
The home screen at `/` once a language is chosen: the top bar over its cards: SINGLE PLAYER (to the Single player doors page), MULTIPLAYER and DAILY together, then STUDY, which opens the Wordbook; each with its icon, name and one short line. A guest's MULTIPLAYER and DAILY cards are locked: muted, with "Sign in to play", and they open nothing. The hub starts no duel itself; M opens the Multiplayer page for an account.
_Avoid_: Title screen, menu, home page

**Area**:
One of the two screens the doors pages open, Single player and Versus, each with its own screen headed by BACK (`< BACK`, on a phone just `<`), which goes back to its doors page as Escape does, and a title strip in its colour beside it (on a phone, on its own row under the top bar).
_Avoid_: Mode, section, tab

**Single player area**:
The area screen at `/play`, opened from the Single player doors page's MINIGAMES, where the player chooses a minigame, its direction and difficulty, and plays against the CPU rival.
_Avoid_: Title screen, solo menu

**Versus area**:
The area screen at `/versus`: the game grid (a card per versus minigame, then RANDOM; picking RANDOM shows a tick box on each game card for the games it draws from) and beside it the settings panel (the Single player area's difficulty switch and, for Word Strike, its direction switch, on the same remembered settings, then FIND OPPONENT over CREATE ROOM); under the panel, JOIN by room code and the versus record: for an account, the record in short with FULL RECORD; for a guest, a line and SIGN IN. The room settings dialog shows the same grid and panel, with DONE. Side by side on a tablet in landscape and a desktop, one column on a phone and a tablet in portrait.
_Avoid_: Versus panel, versus dialog, lobby

**Study card**:
The hub's STUDY card ("Wordbook"): it opens the Wordbook directly. The Study area that once sat between them is gone (#434); `/study` permanently redirects to the Wordbook.
_Avoid_: Study area, Study page, review area

**Top bar**:
The row on top of the hub, the area screens and the Wordbook: the brand, or BACK and an area's (or the Wordbook's) title strip, on the left; the corner on the right. From tablet up the corner is the sound button and SIGN IN (or the account chip with the name) in one frame; on a phone it is one square button, a person icon for a guest or the account's initial, opening a menu that holds SOUND (a guest's: SOUND, LANGUAGE, SIGN IN).

**Active card**:
The minigame card in the Single player area that Enter or PLAY will start: its preview, name, description and PLAY, nothing else. On a desktop it is the one chosen in the side column and fills the rest of the screen; on a phone or tablet it is the middle card of a carousel, with the other minigames peeking dark at its sides, their names written down the edge. ← →, the number keys, a swipe or a tap on a peeking card choose another.
_Avoid_: Selected mode

**Swipe**:
A horizontal touch drag on the minigame carousel in the Single player area; swipe left for the next card, right for the previous, like ← →. It stops at the first and last card. Touch only: on touch there are no < > buttons, which show beside the dots only with a mouse.

**Preview**:
A static picture of one round of a minigame, built from the language pack, shown on its card (not on a phone).

**How-to panel**:
The illustrated steps and the rules for one minigame, under HOW TO PLAY: in the side column on a desktop, in the settings dialog on a phone or tablet.
_Avoid_: Help, tutorial

**Settings dialog**:
On a phone or tablet, the dialog the SETTINGS button opens: titled with the active card's minigame, it holds the difficulty switch, the direction switch (Word Strike only) and the how-to panel, and no PLAY. The SETTINGS button sits above the carousel, as wide as a card, and shows the current difficulty. A desktop shows the same settings in the side column instead.
_Avoid_: Options, settings page, menu

**Gap Guard**:
The minigame in which the player picks the missing piece of a target-language sentence from three options.

**Multiple choice**:
The minigame in which the player is shown a word (or its meaning) and picks the right answer from four options, by tap or the keys 1 to 4. Which way round it asks is random per round, so it has no direction switch; the wrong options are other words of the pack, nearest tier first, never another accepted answer of the same item or a second option with the same meaning. Rounds count in word history under the existing prompt kinds (to target, to base). In a versus room both players get the same way round and the same four options in the same order, fixed by the server.

**Listening**:
The minigame in which the browser speaks a target-language word (its own built-in speech: the best female or the best male voice the pack names for its target language, at random per word, and never a novelty voice when another speaks it) and the player picks its meaning from four options, dealt as Multiple choice deals them, by tap or the keys 1 to 4. The word is not written until the round is over, when the outcome shows it (and its meaning after a miss). REPLAY (or Space) says it again as often as the player likes; the fuse waits, drawn outlined, until the word has been said once. No direction switch: always hear the target word, pick the base meaning. Rounds count in word history under the to-base prompt kind. Its card is last in the Single player area and appears only once the browser's voices are known and one speaks the language; with none it never appears. Also played in versus, where both browsers say the word as the round's prompt shows and the fuse waits a fixed lead instead of each browser's own saying (ADR 0012). No practice duel or daily challenge yet.

**Sentence building**:
The minigame in which the player is shown a sentence in their own language and taps the shuffled words of its translation (**tiles**) into order to build the sentence on the board, then presses CHECK (Enter too). A placed tile leaves a dashed space where it was, and nothing on the board moves as the sentence is built. It reuses each pack's gap sentences of 3 to 8 words: the gap filled with its answer, split on spaces, or into the gap's hand-split **tiles** for a sentence written without spaces. Tiles show bare words so none gives itself away as the first or last: the sentence's opening and final punctuation (¿ ¡ . ? !) sit fixed on the board, and the first word's tile is lower-case unless its gap has `keepCapital` (a sentence starting with a name); the board capitalises whichever word is placed first. Punctuation inside the sentence stays on its word. Any order whose board sentence reads as the sentence or one of its listed orders is right, so identical words are interchangeable; a wrong order is a miss that shows the correct sentence. Tapping a placed tile returns it; by keyboard, Enter or Space places a tile, 1 to 9 place the word bank's tiles by position, and Backspace takes the last back. No direction switch (the base language is always the prompt); difficulty picks the tiers of the item each sentence tests. Rounds count in word history as gap prompts, under the item the sentence tests, so a missed sentence also feeds Gap Guard's practice. Also played in versus, where both players get the same tiles in the same order, the first right CHECK the server receives wins the round, and a wrong CHECK puts that player out of it with their tiles frozen.

**Tile**:
One word of a Sentence building sentence, tapped into order on the board. A gap sentence is split into tiles on its spaces, or, for a sentence written without spaces, by the `tiles` its gap lists, split by hand (`["私", "は", "学生", "です。"]`); those tiles join without spaces on the board. `pnpm check:packs` checks that a gap's tiles join to its filled sentence and that each of its orders is made of the same tiles. Matching pairs' words and meanings are tiles on its board too.
_Avoid_: Chip, block

**Typing race**:
The minigame in which the player types target-language text shown ahead of the caret, as fast and accurately as they can, against one 60-second clock (the same at every difficulty), in the duel frame with no hearts, stages or rival. Before START a WORDS / SENTENCES switch, remembered in this browser, picks the text: a stream of pack words (each word item's target form) or the pack's gap sentences with the gap filled in, from the difficulty's tiers, shuffled with missed items worked in early (its `typing` answers make no cards). Space or Enter finishes the current word, even with mistakes; Backspace works within it. A word is right only when it matches the shown word exactly, accents, capitals and punctuation included; a syllable the keyboard is still composing is shown but not judged. The score is the **WPM**: whole words typed right per minute (not characters / 5, so every pack scores alike); accuracy is words right of words finished. Game over shows TIME'S UP, the WPM, accuracy, words typed, an account's best, Stik's tip and the mistyped words to review. Rounds count in word history under the `typing` prompt kind: a word, or a whole sentence under the item it tests. Its card sits before Listening in the Single player area; no direction switch, practice duel, Gauntlet or daily challenge.

**WPM**:
Typing race's score: words typed right in the run's minute.

**Matching pairs**:
The minigame in which the player pairs words with their meanings on a **board** of 12 mixed, all white tiles: 6 pack words and their 6 meanings, tapped in either order. No two words on a board are the same answer (answer matching accepts a meaning or target form of one for the other), so every tile has exactly one partner; a word left off for that leads the next board. The whole board has one **fuse**, running edge to edge along its top from when the board is dealt; it does not refill when a pair locks in. A right pair leaves the board and scores; a wrong pair breaks one of the player's **hearts** and the miss is kept for the word tile of the pair made. Each pair is scored as it is made and animates on its own: only its two tiles wait, and every other tile can be picked straight away. A cleared board is one **stage** (STAGE band, next board); when the fuse runs out the board ends as TIME UP, a heart breaks, the miss is kept for the board's first pair still on it, and the next board is dealt. There are no rival hearts and no stage bar. The words are always in the base language and their meanings in the target language, so there is no **direction switch** (#323). In versus a board is one round, raced by both players on one shared board (see **Room**).

**Mobile app**:
The native app for iPhone and Android, built with Expo in `apps/mobile`, which plays with the same rules, language packs and interface text as the web app (`@fluency-arcade/core`). It has no guests: a signed-out player sees only sign-in, then picks a language on the language step and sees a hub with the SINGLE PLAYER card, and in the Single player area (the difficulty and Word Strike direction switches over a scrolling list of minigame cards, in the web's order) picks Word Strike, Gap Guard, Multiple choice, Sentence building, Matching pairs or Typing race, played solo to game over and START AGAIN. A player signs in with the web's providers and uses the same account: their app games of every minigame but Typing race then count in word history and best scores, and game over shows the best score and Stik's tip; a Typing race run keeps nothing yet. The hub also has the DAILY card, which plays the day's daily challenge to DAILY DONE: the same set, streak and done state as on the web, so a daily played in one counts in the other. The app remembers the language, the difficulty, Word Strike's direction and Typing race's text on the device, and keeps the session in the device's secure store. It runs in the iOS Simulator and the Android emulator and isn't in the stores yet.
_Avoid_: Native app (when the web app could be meant), Expo app, phone app

## Accounts

**Guest**:
A player who has not signed in. Guests can play everything, but nothing they do is kept after the page closes.
_Avoid_: Anonymous user, logged-out user

**Account**:
A signed-in player's record, reached through one or more sign-in methods: OAuth providers, and an email and password (confirmed by email before the first sign-in; FORGOT PASSWORD? adds a password to an account that has none). Providers are linked, and methods unlinked, on the account page. Progress kept in an account follows the player across devices.
_Avoid_: Profile, user (in interface text)

**Username**:
The name an account goes by on the leaderboards: 3 to 16 Latin letters, digits, spaces, `-` and `_`, unique ignoring case. Every account gets one at first, made from its sign-in name's first word and 4 digits (`Matt4821`), and changes it on the account page. Guests have none.
_Avoid_: Display name, nickname, leaderboard name

**Account menu**:
The menu under the account chip in the top bar: the account's name, then shortcuts to LEADERBOARD, WORDBOOK (with the missed count), DAILY (disabled and marked DONE once today's daily challenge is done), LANGUAGE (opening the language step) and ACCOUNT, then SIGN OUT. Guests see SIGN IN instead.

**Account page**:
The page at `/account` that holds an account's settings: its username with CHANGE, its sign-in methods (each LINKED with UNLINK, or LINK; EMAIL shows only once the account has a password; the last one linked can't be unlinked) and DELETE ACCOUNT. Guests who open it land on the hub.

**Leaderboard**:
The Gauntlet best runs in one language pack and mode (NORMAL or ULTRA), opened from LEADERBOARD on Gauntlet's card in the Single player area, at a Gauntlet game over, and in the account menu (the hub has no card for it while it covers only Gauntlet): two boards, THIS WEEK (runs since Monday 00:00 UTC) and ALL TIME, each the top 10 by rounds survived (one best run per account, ties sharing a rank and ordered by who reached it first) and the viewer's own row pinned under it. Guests see the boards but have no row.
_Avoid_: Ranking, high scores, scoreboard

**Word history**:
An account's record of every round it played (solo, daily, practice, Gauntlet and versus), kept as the round log and item stats. Each recorded game has a mode: solo or versus (or bot, for games against bots before they were removed in #525).
_Avoid_: Mistakes, missed words

**Round log**:
Every round an account played, in order: the item and prompt, the outcome, what the player gave and how long they took.
_Avoid_: Answer history, events

**Item stats**:
An account's running totals for one item and prompt kind: right, wrong and too slow, right answers in a row, and when it was last seen and last missed.
_Avoid_: Word score, mastery

**Challenge**:
One item asked one way: an item and prompt kind, the same key as item stats, in one language pack. Arena (#418) deals challenges by their challenge rating.
_Avoid_: Question, puzzle; the daily challenge is a different thing (a fixed daily duel)

**Challenge rating**:
How hard a challenge is in its language pack, as an Elo rating (ADR 0024), shared by every account and kept in the `challenge_rating` table. A challenge nobody has answered reads its seed: its item's tier, the pack's tiers spread evenly from 800 (easiest) to 1600 (hardest). Every round that goes into word history moves it, as one Elo game against the player (their Arena rating in an Arena match, 1200 everywhere else): a right answer brings it down, a miss (wrong or too slow) sends it up. K is 32 for its first 20 answers, 16 up to 100, then 8; ratings stay between 400 and 2400. Nothing shows it yet.
_Avoid_: Difficulty (that is the player's Easy, Normal or Hard), item rating, word rating

**Run**:
An item's misses in a row in one prompt kind: its most recent outcomes that were a miss (wrong or too slow), ending at its latest answer, counted from the round log. A right answer resets it to 0. Kept per item and prompt kind, as item stats are; the Wordbook's Run filter and opened rows read it.
_Avoid_: Streak (that is the daily challenge's days in a row), losing streak

**Wordbook**:
The page where an account reads its word history one item at a time: every item it has answered outside Typing race, in one list grouped by **label**, DUE, LEARNING, NEW then SOLID (board Wb52List). Each group's header shows its label's three-square meter and its count; an empty group is hidden. Each group shows its first 5 rows, then SHOW 20 MORE while it has more (a link that adds the group's shown count to the URL, for example `?learning=25`); the header folds the group. Each group has a fixed order: DUE by lowest recall chance (items with a missed card first, most recently missed first), LEARNING by soonest due, NEW and SOLID by most recently answered; ties fall back to the item id. Each row shows the target word, its meanings and its label's stat (a missed DUE item's MISSED and the day, another DUE item's recall chance, NEW's answers so far, LEARNING's and SOLID's right answers out of all), and opens like an accordion: a **WHY** line giving its label's reason, then its stats by prompt kind, its **run** (MISSED IN A ROW: the longest of its prompt kinds), right answers in a row, too slow count, average answer time, then three parts worked out from the round log: **HISTORY**, its last 20 answers as squares (right, wrong, too slow; oldest on the left, each named by day, game, direction and outcome) with a speed line once it has 6 timed right answers (its latest 3 right answers' average time against the 3 before: Getting faster or Getting slower at 15% or more, otherwise Steady); **WHERE**, right answers out of all in each game and direction it was answered in (from the round's duel), most answers first, with its **weak spot**; and its wrong answers, most often first, each naming the other pack item it is an answer of (matched ignoring case and accents), headed **MIXED UP WITH** when one does. HISTORY follows the Game filter; WHERE always shows every game. Above the list sit two boards (round 52, option A): FOCUS TODAY, with **due today** and the **trouble words** (round 56, option F), and PROGRESS, with one count per label (each a link to its group) over two charts of rolling 7-day weeks since the account's first round, at most 6: SOLID ITEMS at the end of each week and the share of RIGHT ANSWERS in it, each with this week's value and its change; in the account's first week a line takes the charts' place. Side by side on a desktop (PROGRESS on the left), stacked on a phone or tablet with FOCUS TODAY first. Both are worked out on read from the round log with the label function. Reached from the hub's Study card, the account menu and game over; its BACK (and Escape) goes to the hub however it was opened. A guest who opens it is asked to sign in. Over the groups sit a **search** box, FILTER (which opens the **Game** filter, All, Word Strike, Gap Guard, Matching pairs or Typing race, and the **Difficulty** filter, All then the pack's tiers, in a dialog) and EXPORT TO ANKI. Search matches the item's target word and any accepted answer or meaning, ignoring case and accents; a row stays when the item has history in the chosen game and sits in the chosen tier. While any is set every item is loaded and filtered in the browser, the groups show only the matches, each group's count reads `3/12` (matches of all), and no matches shows NO MATCHES with CLEAR FILTERS. The search and filters are remembered per language in this browser (`localStorage`, never on the account, no setting for it), and CLEAR FILTERS forgets them. Without usable storage the Wordbook starts fresh each time. EXPORT TO ANKI follows the filtered list: the export holds only the matches in group order; with no filter it holds every item, and no matches disables it, with an aria label saying why. Old addresses (`?tab=best`, a page or ORDER) open the Wordbook as it is. PROGRESS ends in ALL PROGRESS, the only way to the **Progress page**. The mobile app's Wordbook still has the MISSED and BEST tabs until #600.
_Avoid_: Word history page (word history is the data), mistakes, review list (that is game over's list)

**Progress page**:
An account's page for one pack (the one the Wordbook shows) at `/wordbook/progress`, opened only from ALL PROGRESS in the Wordbook's PROGRESS box (round 53, option D; #596). A guest who opens it is asked to sign in. One window switch, kept in the URL (`?window=3m`): 4 WEEKS by day (the default), 3 MONTHS by week, ALL TIME by calendar month; only time since the account's first round in the pack is drawn. Four charts, each with its caption, what it means and an aria label giving its first and last values: SOLID ITEMS (items SOLID at each point, by replaying the **label** function over the round log, with the count now and its change over the window), RIGHT ANSWERS (share right per point outside Typing race, wrong or too slow being a miss, with the window's share and its change on the window before), SPEED (average time of right answers per point, plus the share of all answers too slow) and **Pack coverage**. Under 7 days since the first round, the charts give way to the first week's line. Worked out on read from the round log (`packages/core/src/features/progress-page/`); nothing is stored. Under the charts, the BREAKDOWN table (#605) with a GAME / DIFFICULTY / PROMPT switch, also kept in the URL (`?by=prompt`; GAME the default): one row for each minigame but Typing race, each difficulty (the item's **tier**) or each prompt kind (target to base, where Listening counts; base to target; gap sentences; matching pairs), always all of them, one never played reading NOT PLAYED YET. Each row shows SOLID now with its change this week, the share RIGHT over the window with its change this week (the last 7 days against the 7 before), SPEED with the share too slow, and a small chart of its SOLID items; in its first week the changes are a dash. A game row counts an item, by its label, from its first round in that game, so game rows can add up to more than the total; an Arena round counts under its challenge's minigame. A prompt row counts SOLID **cards**. Pressing a row opens its own SOLID ITEMS, RIGHT ANSWERS and SPEED charts under it, each captioned, and closes the one open before; a row never played doesn't open.
_Avoid_: Stats page, dashboard

**Pack coverage**:
How much of a pack an account has met, per difficulty (EASY, NORMAL, HARD, the tiers the Wordbook's filter names): the share of the tier's items still asked that were answered at least once outside Typing race (seen), and the share SOLID now. Always as of now; on the **Progress page** it doesn't follow the window.
_Avoid_: Completion, progress bar

**Weak spot**:
The game and direction an item does worst in, shown under WHERE in its opened row as "Trips you up: Word Strike to Korean": the lowest WHERE line whose right rate is at least 30 points below the item's best line, both lines with 3 answers or more; an item has at most one, and often none.
_Avoid_: Weak word, problem area

**Label**:
Where an item stands in the Wordbook, worked out on read from its cards (ADR 0028) by one function, `itemLabel` in `packages/core/src/features/wordbook/itemLabel.ts`, checked in this order: **DUE** when any of its cards is due; **NEW** when it has fewer than 3 answers in all; **SOLID** when every card's stability is 21 days or more; **LEARNING** otherwise. Every item an account has answered outside Typing race has exactly one label.
_Avoid_: Mastery, level, weak word, slipping

**Anki export**:
A ready-made Anki deck (`.apkg`) of every item in the Wordbook (only the matches while it is filtered), in group order, that opens straight into Anki (double-click, or File › Import) as the deck `<game name>::<target language>`. It carries its own two note types: one **item card** per item on `<game name>` (front the target, back every accepted answer or the grammar description) and, for any item answered in Gap Guard, one **gap card** per gap sentence testing it on `<game name> Cloze` (the sentence with its blank as a cloze, `{{c1::answer}}`, its translation on the front, and the tested item on the back). Ids are stable: a note's guid comes from the item or prompt id, and the note types and deck have fixed ids, so importing a later export updates the same notes (those from the old MISSED and BEST exports too) and keeps their review history. Built in the browser, for accounts only, with its deck writer loaded on tap (ADR 0015). Known limit: notes imported earlier from #73's text file sit on the player's own Basic note type, and Anki skips an incoming note whose guid matches but whose note type differs, so those stay as they were until the player deletes them and imports again.
_Avoid_: Deck, flashcard export, download

## Development

**E2E test**:
A browser test in `e2e/` that plays the app the way a player does, through the real pages, on a desktop (Chromium) and a phone (WebKit), against a production build and the throwaway test database (ADR 0021). It waits on what the page shows (roles, text, URLs), never on fixed delays. A PR that adds or changes a player-facing flow adds or updates its E2E test.
_Avoid_: Integration test, UI test, Playwright test (the tool, not the kind of test)
