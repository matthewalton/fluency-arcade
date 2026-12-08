import {
  type Breakdown,
  BREAKDOWNS,
} from "@fluency-arcade/core/features/progress-page/breakdown";
import {
  type ProgressWindow,
  WINDOWS,
} from "@fluency-arcade/core/features/progress-page/progressSeries";

type Params = Record<string, string | string[] | undefined>;

/** The Progress page's address; 4 WEEKS and GAME, the defaults, are left out. */
export function progressHref(window: ProgressWindow, by: Breakdown = "game") {
  const query = new URLSearchParams([
    ...(window === "4w" ? [] : [["window", window]]),
    ...(by === "game" ? [] : [["by", by]]),
  ]).toString();

  return query ? `/wordbook/progress?${query}` : "/wordbook/progress";
}

const first = (v: string | string[] | undefined) => [v].flat().at(0);

/** The window a Progress page URL names (`?window=3m`); 4 WEEKS when missing or unknown. */
export function readWindow(params: Params): ProgressWindow {
  const v = first(params.window);

  return WINDOWS.find((w) => w === v) ?? "4w";
}

/** The breakdown table's switch a Progress page URL names (`?by=prompt`); GAME when missing or unknown. */
export function readBy(params: Params): Breakdown {
  const v = first(params.by);

  return BREAKDOWNS.find((b) => b === v) ?? "game";
}
