import {
  type ProgressWindow,
  WINDOWS,
} from "@fluency-arcade/core/features/progress-page/progressSeries";

/** The Progress page's address; 4 WEEKS, the default, is left out. */
export const progressHref = (window: ProgressWindow) =>
  window === "4w"
    ? "/wordbook/progress"
    : `/wordbook/progress?window=${window}`;

/** The window a Progress page URL names (`?window=3m`); 4 WEEKS when missing or unknown. */
export function readWindow(
  params: Record<string, string | string[] | undefined>,
): ProgressWindow {
  const v = [params.window].flat().at(0);

  return WINDOWS.find((w) => w === v) ?? "4w";
}
