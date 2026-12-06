/**
 * Gauntlet runs on the server: the check on a finished run the browser
 * sends, and each mode's best from the saved runs. Plain functions, so
 * `node --test` can test them; only types reach the browser.
 */
import { GAUNTLET_MODES } from "@fluency-arcade/core/config/game";
import type { GauntletMode } from "@fluency-arcade/core/features/gauntlet/gauntlet";
import { listPacks } from "@fluency-arcade/core/packs/index";
import { z } from "zod";

/** Far more rounds than a run can survive. */
const MAX_ROUNDS = 100_000;

const runSchema = z.strictObject({
  /** Made by the browser, so a run sent twice is only kept once. */
  id: z.uuid(),
  packId: z.string().refine((id) => listPacks().some((p) => p.id === id)),
  mode: z.enum(GAUNTLET_MODES),
  /** Rounds survived: the run's score. */
  rounds: z.int().min(0).max(MAX_ROUNDS),
});

/** A finished Gauntlet run as the browser sends it. */
export type GauntletRunRecord = z.infer<typeof runSchema>;

/** The run, if it is one: a known pack and mode, and a whole number of rounds; null otherwise. */
export function parseGauntletRun(input: unknown): GauntletRunRecord | null {
  const parsed = runSchema.safeParse(input);

  return parsed.success ? parsed.data : null;
}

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
