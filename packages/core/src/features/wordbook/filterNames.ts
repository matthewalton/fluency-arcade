import { DIFFICULTIES, MAX_TIER } from "../../config/game.ts";
import { GAME_MINIGAME, type GameFilter } from "./wordbookFilter.ts";

/** The filters' interface text: an app's translator (next-intl's on the web, use-intl's in the mobile app), which reads these keys. */
type FilterCopy = (
  key:
    | "wordbook.filterAll"
    | `modes.${(typeof GAME_MINIGAME)[keyof typeof GAME_MINIGAME]}`
    | `difficulty.names.${(typeof DIFFICULTIES)[number]}`,
) => string;

export const gameName = (g: GameFilter, t: FilterCopy) =>
  g === "all"
    ? t("wordbook.filterAll")
    : t(`modes.${GAME_MINIGAME[g]}`).toUpperCase();

/** The difficulty a tier is shown as, named as the duel setup names it: the one whose top tier it is. */
export function tierName(n: number, t: FilterCopy): string {
  const difficulty = DIFFICULTIES.find((d) => MAX_TIER[d] === n);

  return difficulty ? t(`difficulty.names.${difficulty}`) : String(n);
}
