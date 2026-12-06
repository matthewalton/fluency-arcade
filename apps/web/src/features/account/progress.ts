import type { GauntletMode } from "@fluency-arcade/core/features/gauntlet/gauntlet";

import { saveAccountBest } from "@/features/account/server/progress";
import { saveGauntletRun } from "@/features/gauntlet/server/gauntlet";

import {
  type AccountProgress,
  bestIn,
  GUEST,
  sendsBest,
  sendsDuel,
  signedIn,
  withBest,
  withBests,
} from "./accountProgress";

/**
 * Best scores, for accounts only (ADR 0008). A guest has none: nothing is
 * tracked, in the browser or in memory. Set from the session as soon as it
 * is known; the account's scores are held here once loaded, and new bests
 * are written to the server.
 */
let progress: AccountProgress = GUEST;

/** Signed out or a guest: no best scores, and nothing is recorded. */
export function setGuestProgress() {
  progress = GUEST;
}

/** The session has a signed-in account: its duels and bests are recorded from now on. */
export function setSignedInProgress() {
  progress = signedIn(progress);
}

export function setAccountProgress(
  packId: string,
  bests: Record<string, number>,
) {
  progress = withBests(progress, packId, bests);
}

/** The account's best score, or null for a guest and while its bests are still loading. */
export function getBest(packId: string, minigameId: string): number | null {
  return bestIn(progress, packId, minigameId);
}

/** A finished duel's score: sent to the server if it may be a new best. */
export function recordBest(packId: string, minigameId: string, score: number) {
  if (!sendsBest(progress, packId, minigameId, score)) {
    return;
  }

  progress = withBest(progress, packId, minigameId, score);

  const save = async () => {
    try {
      await saveAccountBest({ packId, minigameId, score });
    } catch {
      // Offline or signed out elsewhere: the score shows this session only.
    }
  };

  void save();
}

/** Whether a duel with this many rounds goes to word history: signed in, and at least one round. */
export function recordsDuel(rounds: number): boolean {
  return sendsDuel(progress, rounds);
}

/**
 * A finished Gauntlet run: saved to a signed-in account, where its id keeps a
 * double send to one row. A guest's run isn't kept (ADR 0008).
 */
export function recordRun(run: {
  id: string;
  packId: string;
  mode: GauntletMode;
  rounds: number;
}) {
  if (!progress.signedIn) {
    return;
  }

  const save = async () => {
    try {
      await saveGauntletRun(run);
    } catch {
      // Offline or signed out elsewhere: the run shows this time but isn't kept.
    }
  };

  void save();
}
