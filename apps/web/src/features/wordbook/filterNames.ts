import { DIFFICULTIES, MAX_TIER } from "@fluency-arcade/core/config/game";

import {
  GAME_MINIGAME,
  type GameFilter,
  type RunFilter,
  type WhenFilter,
} from "@/features/wordbook/wordbookFilter";
import type { Translator } from "@/i18n/translator";

export const whenName = (w: WhenFilter, t: Translator): string =>
  ({
    all: t("wordbook.filterAll"),
    "7": t("wordbook.when7"),
    "30": t("wordbook.when30"),
  })[w];

export const runName = (r: RunFilter, t: Translator): string =>
  ({
    any: t("wordbook.runAny"),
    "2": t("wordbook.run2"),
    "3": t("wordbook.run3"),
  })[r];

export const gameName = (g: GameFilter, t: Translator) =>
  g === "all"
    ? t("wordbook.filterAll")
    : t(`modes.${GAME_MINIGAME[g]}`).toUpperCase();

/** The difficulty a tier is shown as, named as the duel setup names it: the one whose top tier it is. */
export function tierName(n: number, t: Translator): string {
  const difficulty = DIFFICULTIES.find((d) => MAX_TIER[d] === n);

  return difficulty ? t(`difficulty.names.${difficulty}`) : String(n);
}
