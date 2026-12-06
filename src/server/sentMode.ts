/**
 * The modes a browser may send a duel to word history in (ADR 0008, #452).
 * No database here; relative imports keep it loadable by `node --test`.
 */
import type { DUEL_MODES } from "./schema.ts";

/** A solo duel or a bot game; versus rounds are written by the server alone. */
export const SENT_MODES = [
  "solo",
  "bot",
] as const satisfies readonly (typeof DUEL_MODES)[number][];

type SentMode = (typeof SENT_MODES)[number];

/** Whether a sent duel fits its mode: a bot game keeps no best score and is never a daily challenge. */
export const fitsMode = (d: {
  mode: SentMode;
  score: number;
  daily?: { day: string } | null;
}): boolean => d.mode === "solo" || (d.score === 0 && !d.daily);
