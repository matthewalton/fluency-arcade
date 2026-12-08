import { offersGauntlet } from "@fluency-arcade/core/features/gauntlet/gauntlet";
import { modeName } from "@fluency-arcade/core/game/modeName";

import type { AnyMinigame } from "@/game/types";
import type { Translator } from "@/i18n/translator";

/** Gauntlet's card id on the Single player list: it is not a minigame of its own. */
export const GAUNTLET_ID = "gauntlet";

/** The Gauntlet card: a run of random minigames, first on the Single player list. */
type GauntletCard = { id: typeof GAUNTLET_ID };

const GAUNTLET_CARD: GauntletCard = { id: GAUNTLET_ID };

/** A card on the Single player list: Gauntlet, or one minigame. */
export type SoloCard = GauntletCard | AnyMinigame;

/**
 * The Single player cards: Gauntlet first while it can run (`offersGauntlet`),
 * then each minigame.
 */
export const soloCards = (minigames: readonly AnyMinigame[]): SoloCard[] =>
  offersGauntlet(minigames.map((m) => m.id))
    ? [GAUNTLET_CARD, ...minigames]
    : [...minigames];

/** The card's name as written, before it is upper-cased for a button. */
export const cardName = (card: SoloCard, t: Translator): string =>
  card.id === GAUNTLET_ID ? t("gauntlet.name") : modeName(t, card.id);
