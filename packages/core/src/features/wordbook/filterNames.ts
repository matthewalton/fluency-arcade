import { DIFFICULTIES, MAX_TIER } from "../../config/game.ts";
import {
  GAME_MINIGAME,
  type GameFilter,
  type RunFilter,
  type WhenFilter,
  type WordbookOrder,
} from "./wordbookFilter.ts";

/** The filters' and orders' interface text: an app's translator (next-intl's on the web, use-intl's in the mobile app), which reads these keys. */
type FilterCopy = (
  key:
    | `wordbook.${
        | "filterAll"
        | "when7"
        | "when30"
        | "runAny"
        | "run2"
        | "run3"
        | "newest"
        | "oldest"
        | "mostMissed"
        | "slowest"
        | "tooSlowOrder"}`
    | `modes.${(typeof GAME_MINIGAME)[keyof typeof GAME_MINIGAME]}`
    | `difficulty.names.${(typeof DIFFICULTIES)[number]}`,
) => string;

export const whenName = (w: WhenFilter, t: FilterCopy): string =>
  ({
    all: t("wordbook.filterAll"),
    "7": t("wordbook.when7"),
    "30": t("wordbook.when30"),
  })[w];

export const runName = (r: RunFilter, t: FilterCopy): string =>
  ({
    any: t("wordbook.runAny"),
    "2": t("wordbook.run2"),
    "3": t("wordbook.run3"),
  })[r];

export const gameName = (g: GameFilter, t: FilterCopy) =>
  g === "all"
    ? t("wordbook.filterAll")
    : t(`modes.${GAME_MINIGAME[g]}`).toUpperCase();

/** MISSED's ORDER choices as the player reads them. */
export const orderName = (o: WordbookOrder, t: FilterCopy): string =>
  ({
    newest: t("wordbook.newest"),
    oldest: t("wordbook.oldest"),
    most: t("wordbook.mostMissed"),
    slowest: t("wordbook.slowest"),
    tooSlow: t("wordbook.tooSlowOrder"),
  })[o];

/** The difficulty a tier is shown as, named as the duel setup names it: the one whose top tier it is. */
export function tierName(n: number, t: FilterCopy): string {
  const difficulty = DIFFICULTIES.find((d) => MAX_TIER[d] === n);

  return difficulty ? t(`difficulty.names.${difficulty}`) : String(n);
}
