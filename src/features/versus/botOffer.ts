/**
 * PLAY A BOT, offered when FIND OPPONENT finds nobody (#397): the bot game
 * with the searcher's settings. Relative imports keep it loadable by `node --test`.
 */
import type { BotId } from "../../config/game.ts";
import type { Difficulty } from "../../game/types.ts";
import { botSearch } from "../bot/botGame.ts";
import type { RoomChoice } from "./versusRounds.ts";

/** The bot PLAY A BOT offers for each searched difficulty: SAGE, not BLITZ, is the steady Hard bot. */
const OFFER_BOT = {
  easy: "pip",
  normal: "dash",
  hard: "sage",
} as const satisfies Record<Difficulty, BotId>;

/** PLAY A BOT's bot game: the searcher's game (or RANDOM's ticks) and direction, against the bot for their difficulty. */
export const botOfferHref = (
  choice: Pick<RoomChoice, "minigame" | "random" | "direction" | "difficulty">,
) =>
  `/versus/bot?${botSearch({
    bot: OFFER_BOT[choice.difficulty],
    game: choice.minigame,
    random: choice.random ? [...choice.random] : null,
    direction: choice.direction,
  })}`;
