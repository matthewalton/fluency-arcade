import type { GauntletMode } from "./gauntlet.ts";

/** An account's best run in each mode, 0 where it has none. */
export type BestRuns = Record<GauntletMode, number>;

/** Each mode's best from the highest saved run per mode (`max(rounds)` grouped by mode). */
export function bestRuns(
  rows: readonly { mode: GauntletMode; best: number }[],
): BestRuns {
  const best = (mode: GauntletMode) =>
    rows.find((r) => r.mode === mode)?.best ?? 0;

  return { normal: best("normal"), ultra: best("ultra") };
}

/** Whether a value read from the server is an account's best runs: a whole number per mode. */
export function isBestRuns(value: unknown): value is BestRuns {
  return (
    value !== null &&
    typeof value === "object" &&
    "normal" in value &&
    typeof value.normal === "number" &&
    "ultra" in value &&
    typeof value.ultra === "number"
  );
}
