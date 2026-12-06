/**
 * The modes a browser may send a duel to word history in (ADR 0008, #452).
 * No database here; relative imports keep it loadable by `node --test`.
 */
import type { BotId } from "../config/game.ts";
import type { BOT_RESULTS, DUEL_MODES } from "./schema.ts";

/** A solo duel or a bot game; versus rounds are written by the server alone. */
export const SENT_MODES = [
  "solo",
  "bot",
] as const satisfies readonly (typeof DUEL_MODES)[number][];

type SentMode = (typeof SENT_MODES)[number];

/**
 * Whether a sent duel fits its mode: a bot game keeps no best score, is
 * never a daily challenge, and carries its bot and result (#451), which no
 * other duel does.
 */
export const fitsMode = (d: {
  mode: SentMode;
  score: number;
  daily?: { day: string } | null;
  bot?: BotId | null;
  botResult?: (typeof BOT_RESULTS)[number] | null;
}): boolean =>
  d.mode === "solo"
    ? d.bot == null && d.botResult == null
    : d.score === 0 && !d.daily && d.bot != null && d.botResult != null;
