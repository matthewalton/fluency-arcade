import { canDeal, type RoomSettings } from "../features/versus/versusRounds.ts";
import type { LanguagePack } from "../packs/types.ts";
import {
  VERSUS_MINIGAME_IDS,
  type VersusMinigameId,
} from "./minigames/shared/ids.ts";

/** A Versus game card: one game, or RANDOM. */
export type GamePick = VersusMinigameId | "random";

/** Whether RANDOM can be picked: it needs two games that can deal. */
export const canPickRandom = (dealable: (m: VersusMinigameId) => boolean) =>
  VERSUS_MINIGAME_IDS.filter(dealable).length >= 2;

/** One card in the Versus game grid. */
interface GameCard {
  pick: GamePick;
  /** Picked: the selected style. While RANDOM is picked, only RANDOM's card is. */
  on: boolean;
  /** RANDOM's tick box in the card's corner; its space is kept while hidden, so nothing shifts. */
  tick: "hidden" | "on" | "off";
  /** Nothing to deal at these settings (or, for RANDOM, fewer than two games can deal): greyed. */
  disabled: boolean;
}

/**
 * Whether this browser offers a game at these settings: it has something to
 * deal (taken as yes until the pack's content loads, `content` null), and
 * for Listening, the browser has a voice for the pack's language (`speaks`),
 * which the server can't know.
 */
export const dealableHere =
  (
    content: LanguagePack | null,
    settings: Omit<RoomSettings, "minigame">,
    speaks: boolean,
  ) =>
  (minigame: VersusMinigameId): boolean =>
    (minigame !== "listening" || speaks) &&
    (!content || canDeal(content, { ...settings, minigame }));

/**
 * The Versus game grid's cards: one per versus minigame, then RANDOM.
 * LISTENING, last of the games, shows only in a browser with a voice for the
 * pack's language (`speaks`), as on the Single player cards.
 */
export function gameCards({
  pick,
  ticked,
  dealable,
  speaks,
}: {
  pick: GamePick;
  ticked: readonly VersusMinigameId[];
  dealable: (m: VersusMinigameId) => boolean;
  speaks: boolean;
}): GameCard[] {
  const games = VERSUS_MINIGAME_IDS.filter((m) => m !== "listening" || speaks);

  return [...games, "random" as const].map((p) => ({
    pick: p,
    on: p === pick,
    tick:
      pick !== "random" || p === "random"
        ? "hidden"
        : ticked.includes(p)
          ? "on"
          : "off",
    disabled: p === "random" ? !canPickRandom(dealable) : !dealable(p),
  }));
}

/** RANDOM's ticks after a game card is pressed: that game switched, or null when it would leave fewer than two ticked. */
export function toggleTick(
  ticked: readonly VersusMinigameId[],
  game: VersusMinigameId,
): VersusMinigameId[] | null {
  const next = VERSUS_MINIGAME_IDS.filter(
    (m) => (m === game) !== ticked.includes(m),
  );

  return next.length >= 2 ? next : null;
}

/** What is picked: one game, or RANDOM with the game picked before it kept for when RANDOM is pressed again. */
export interface Picked {
  game: VersusMinigameId;
  random: boolean;
}

/** The pick after a card is pressed outside RANDOM's ticks: a game picks it; RANDOM picks RANDOM, or, pressed again, goes back to the game picked before. */
export const pressPick = (picked: Picked, pressed: GamePick): Picked =>
  pressed === "random"
    ? { game: picked.game, random: !picked.random }
    : { game: pressed, random: false };
