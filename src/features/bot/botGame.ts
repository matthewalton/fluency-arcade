/**
 * A bot game's setup (ADR 0021): the bot, the game (or RANDOM's ticks) and
 * the direction, carried in `/versus/bot`'s search params so a reload
 * replays it, and the rounds it deals. Dealing reuses versus's, at the bot's
 * level. Relative imports keep it loadable by `node --test`.
 */
import { BOT_IDS, type BotId, BOTS, DEFAULT_BOT } from "../../config/game.ts";
import {
  BOT_MINIGAME_IDS,
  type BotMinigameId,
} from "../../game/minigames/shared/ids.ts";
import type { Direction, Round } from "../../game/types.ts";
import { seededRandom } from "../../lib/random.ts";
import type { LanguagePack } from "../../packs/types.ts";
import {
  drawGame,
  roomRound,
  type RoomSettings,
} from "../versus/versusRounds.ts";

export interface BotSetup {
  bot: BotId;
  /** The game picked; under RANDOM, the one picked before it. */
  game: BotMinigameId;
  /** RANDOM's ticked games, two or more; null for one fixed game. */
  random: BotMinigameId[] | null;
  /** Word Strike's direction. */
  direction: Direction;
}

/** A page's search params, as Next.js hands them over. */
type SearchParams = Partial<Record<string, string | string[]>>;

const isBotId = (v: unknown): v is BotId => BOT_IDS.some((id) => id === v);

export const isBotMinigame = (v: unknown): v is BotMinigameId =>
  BOT_MINIGAME_IDS.some((id) => id === v);

const one = (v: string | string[] | undefined) =>
  Array.isArray(v) ? v.at(0) : v;

/** The setup a PLAY link carries; anything missing or unknown takes the defaults (DASH, Word Strike, base → target). */
export function parseBotSetup(params: SearchParams): BotSetup {
  const bot = one(params.bot);
  const game = one(params.game);
  const ticked = (one(params.random) ?? "").split(",").filter(isBotMinigame);

  return {
    bot: isBotId(bot) ? bot : DEFAULT_BOT,
    game: isBotMinigame(game) ? game : "word-strike",
    random: ticked.length >= 2 ? ticked : null,
    direction: one(params.direction) === "toBase" ? "toBase" : "toTarget",
  };
}

/** The search params of a PLAY link for this setup, without the `?`. */
export function botSearch(setup: BotSetup): string {
  const params = new URLSearchParams({
    bot: setup.bot,
    game: setup.game,
    direction: setup.direction,
  });

  if (setup.random) {
    params.set("random", setup.random.join(","));
  }

  return params.toString();
}

/** A bot game's settings for one match: the bot's level is its difficulty. */
export const botSettings = (
  bot: BotId,
  direction: Direction,
  minigame: BotMinigameId,
): RoomSettings & { minigame: BotMinigameId } => ({
  minigame,
  direction,
  difficulty: BOTS[bot].difficulty,
  raceText: "words",
});

/** The next match's game: the picked one, or one of RANDOM's ticks that can deal, never `previous` while another can. */
export function drawBotGame(
  pack: LanguagePack,
  setup: BotSetup,
  previous: BotMinigameId | null,
): BotMinigameId {
  if (!setup.random) {
    return setup.game;
  }

  const drawn = drawGame(
    pack,
    botSettings(setup.bot, setup.direction, setup.game),
    setup.random,
    previous,
  );

  return isBotMinigame(drawn) ? drawn : setup.game;
}

/** A dealt prompt as a round, its options ordered from the match's seed (versus's `roomRound`). */
export const botRound = (
  pack: LanguagePack,
  settings: RoomSettings,
  promptId: string,
  seed: string,
): Round =>
  roomRound(pack, settings, promptId, (option) =>
    seededRandom(`${seed}:${option}`)().toFixed(9),
  );
