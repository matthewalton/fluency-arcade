import { DIFFICULTIES, MAX_TIER } from "@/config/game";
import {
  GAME_MINIGAME,
  type GameFilter,
  type RunFilter,
  type WhenFilter,
} from "@/features/wordbook/wordbookFilter";
import { strings } from "@/i18n/strings";

const s = strings.wordbook;

export const WHEN_NAMES: Record<WhenFilter, string> = {
  all: s.filterAll,
  "7": s.when7,
  "30": s.when30,
};

export const RUN_NAMES: Record<RunFilter, string> = {
  any: s.runAny,
  "2": s.run2,
  "3": s.run3,
};

/** The difficulty a tier is shown as, named as the duel setup names it: the one whose top tier it is. */
const TIER_NAMES: Partial<Record<number, string>> = Object.fromEntries(
  DIFFICULTIES.map((d) => [MAX_TIER[d], strings.difficulty.names[d]]),
);

export const gameName = (g: GameFilter) =>
  g === "all" ? s.filterAll : strings.modes[GAME_MINIGAME[g]].toUpperCase();

export const tierName = (n: number) => TIER_NAMES[n] ?? String(n);
