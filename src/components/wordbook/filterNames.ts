import { DIFFICULTIES, MAX_TIER } from "@/config/game";
import { fill, strings } from "@/i18n/strings";
import {
  GAME_MINIGAME,
  type GameFilter,
  type RunFilter,
  type WhenFilter,
  type WordbookFilters,
} from "@/lib/wordbookFilter";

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

/** The chip text for a Game filter other than ALL. */
const GAME_CHIPS = {
  "word-strike": s.chipWordStrike,
  gap: s.chipGap,
  match: s.chipMatch,
} as const;

/** The difficulty a tier is shown as, named as the duel setup names it: the one whose top tier it is. */
const TIER_NAMES: Partial<Record<number, string>> = Object.fromEntries(
  DIFFICULTIES.map((d) => [MAX_TIER[d], strings.difficulty.names[d]]),
);

export const gameName = (g: GameFilter) =>
  g === "all" ? s.filterAll : strings.modes[GAME_MINIGAME[g]].toUpperCase();

export const tierName = (n: number) => TIER_NAMES[n] ?? String(n);

/** One filter that is on, as a chip: its text and the filters with it cleared. */
type Chip = { key: string; text: string; clear: WordbookFilters };

/** The chips under the search box, one per filter that is on. */
export function chipsOf(f: WordbookFilters): Chip[] {
  const chips: Chip[] = [];

  if (f.game !== "all") {
    chips.push({
      key: "game",
      text: GAME_CHIPS[f.game],
      clear: { ...f, game: "all" },
    });
  }

  if (f.tier !== "all") {
    chips.push({
      key: "tier",
      text: tierName(f.tier),
      clear: { ...f, tier: "all" },
    });
  }

  if (f.when !== "all") {
    chips.push({
      key: "when",
      text: WHEN_NAMES[f.when],
      clear: { ...f, when: "all" },
    });
  }

  if (f.run !== "any") {
    chips.push({
      key: "run",
      text: fill(s.chipRun, { n: RUN_NAMES[f.run] }),
      clear: { ...f, run: "any" },
    });
  }

  return chips;
}
