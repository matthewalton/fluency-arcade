import {
  packCoverage,
  type TierCoverage,
} from "@fluency-arcade/core/features/progress-page/packCoverage";
import {
  type ProgressSeries,
  progressSeries,
  type ProgressWindow,
} from "@fluency-arcade/core/features/progress-page/progressSeries";
import { labelTimeline } from "@fluency-arcade/core/features/wordbook/wordbookLabels";
import { loadPack } from "@fluency-arcade/core/packs/index";

import { readAnswerRows } from "@/features/study/server/data/due";

import "server-only";

/** What the Progress page shows for one pack and window. */
export type Progress = {
  series: ProgressSeries;
  coverage: TierCoverage[];
};

/**
 * The Progress page for an account in one pack (#596), worked out on read
 * from its round log with the Wordbook's labels: nothing is stored. Rounds
 * of items the pack doesn't know are left out, as the Wordbook leaves them
 * out. The caller has read the session and checked the pack.
 */
export async function readProgress(
  userId: string,
  packId: string,
  window: ProgressWindow,
): Promise<Progress> {
  const [pack, all] = await Promise.all([
    loadPack(packId),
    readAnswerRows(userId, packId),
  ]);
  const items = [...pack.words, ...pack.grammar];
  const known = new Set(items.map((i) => i.id));
  const rows = all.filter((r) => known.has(r.itemId));
  const now = new Date();
  const labelsAt = labelTimeline(rows);

  return {
    series: progressSeries(rows, labelsAt, window, now),
    coverage: packCoverage(items, labelsAt(now)),
  };
}
