import type { Minigame } from "@/game/types";
import type { Strings } from "@/i18n/en";

/** Gauntlet's card id on the Single player list: it is not a minigame of its own. */
export const GAUNTLET_ID = "gauntlet";

/** The Gauntlet card: a run of random minigames, first on the Single player list. */
type GauntletCard = { id: typeof GAUNTLET_ID };

const GAUNTLET_CARD: GauntletCard = { id: GAUNTLET_ID };

/** A card on the Single player list: Gauntlet, or one minigame. */
export type SoloCard = GauntletCard | Minigame;

/**
 * The Single player cards: Gauntlet first, while at least two minigames can
 * deal (a run never deals the same game twice in a row), then each minigame.
 */
export const soloCards = (minigames: readonly Minigame[]): SoloCard[] =>
  minigames.length >= 2 ? [GAUNTLET_CARD, ...minigames] : [...minigames];

/** The card's name as written, before it is upper-cased for a button. */
export const cardName = (card: SoloCard, strings: Strings): string =>
  card.id === GAUNTLET_ID
    ? strings.gauntlet.name
    : (strings.modes[card.id] ?? card.id);
