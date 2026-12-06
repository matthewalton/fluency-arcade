/**
 * What the browser knows of the account's best scores, and what it sends to
 * the server (ADR 0008). Whether anything is recorded goes by the session
 * alone: a signed-in account's duels and new bests are sent even if its best
 * scores never load.
 */
export type AccountProgress =
  | { signedIn: false }
  | {
      signedIn: true;
      /** One pack's best scores per minigame; null until they load. */
      bests: { packId: string; scores: Record<string, number> } | null;
    };

/** A guest, or the session not known yet: nothing is recorded. */
export const GUEST: AccountProgress = { signedIn: false };

/** The session has a signed-in account; bests already loaded stay. */
export const signedIn = (progress: AccountProgress): AccountProgress =>
  progress.signedIn ? progress : { signedIn: true, bests: null };

/** The account's bests in a pack, as loaded; a guest stays a guest. */
export const withBests = (
  progress: AccountProgress,
  packId: string,
  scores: Record<string, number>,
): AccountProgress =>
  progress.signedIn ? { signedIn: true, bests: { packId, scores } } : progress;

/** The best score to show; null for a guest and while the pack's bests are unknown. */
export function bestIn(
  progress: AccountProgress,
  packId: string,
  minigameId: string,
): number | null {
  if (!progress.signedIn || progress.bests?.packId !== packId) {
    return null;
  }

  return progress.bests.scores[minigameId] ?? 0;
}

/** Whether a finished or abandoned duel goes to word history. */
export const sendsDuel = (progress: AccountProgress, rounds: number) =>
  progress.signedIn && rounds > 0;

/**
 * Whether a duel's score goes to the server as a possible best: a signed-in
 * account's score that beats the loaded best, or any score while that pack's
 * bests are unknown (the server keeps the higher).
 */
export function sendsBest(
  progress: AccountProgress,
  packId: string,
  minigameId: string,
  score: number,
): boolean {
  if (!progress.signedIn || score <= 0) {
    return false;
  }

  const best = bestIn(progress, packId, minigameId);

  return best == null || score > best;
}

/** Raises the loaded best for a score just sent. */
export function withBest(
  progress: AccountProgress,
  packId: string,
  minigameId: string,
  score: number,
): AccountProgress {
  const best = bestIn(progress, packId, minigameId);

  if (!progress.signedIn || !progress.bests || best == null) {
    return progress;
  }

  return withBests(progress, packId, {
    ...progress.bests.scores,
    [minigameId]: Math.max(score, best),
  });
}
