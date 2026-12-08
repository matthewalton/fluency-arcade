import { focusItems } from "@fluency-arcade/core/features/wordbook/focusItems";
import { progressWeeks } from "@fluency-arcade/core/features/wordbook/progressWeeks";
import {
  type FocusKind,
  weakSpot,
} from "@fluency-arcade/core/features/wordbook/weakSpot";
import type { WordbookBoards } from "@fluency-arcade/core/features/wordbook/wordbook";
import { labelItems } from "@fluency-arcade/core/features/wordbook/wordbookLabels";
import type { AnswerRow } from "@fluency-arcade/core/game/fsrs/dueCards";
import { gapsByItem } from "@fluency-arcade/core/game/minigames/gap-guard/gapGuardRounds";
import { practiceWords } from "@fluency-arcade/core/game/minigames/word-strike/wordStrikeRounds";
import { askableGaps, loadPack } from "@fluency-arcade/core/packs/index";
import type { LanguagePack } from "@fluency-arcade/core/packs/types";

import { readAnswerRows } from "@/features/study/server/data/due";

import "server-only";

/** The ids among `ids` a practice duel in this way can ask: gap sentences for Gap Guard, words for the rest. */
function askableIn(
  pack: LanguagePack,
  kind: FocusKind,
  ids: readonly string[],
) {
  if (kind === "gap") {
    const byItem = gapsByItem(askableGaps(pack));

    return ids.filter((id) => byItem.has(id));
  }

  return practiceWords(pack, ids).map((w) => w.id);
}

/**
 * FOCUS TODAY and PROGRESS for an account in one pack (#599), worked out
 * from its round log on read with the Wordbook's labels: nothing is stored.
 * Rounds of items the pack doesn't know are left out, as the list leaves
 * them out. The caller has read the session and checked the pack; `answers`
 * is its round log in the pack when the caller has already started that read.
 */
export async function readWordbookBoards(
  userId: string,
  packId: string,
  answers: Promise<AnswerRow[]> = readAnswerRows(userId, packId),
): Promise<WordbookBoards> {
  const [pack, all] = await Promise.all([loadPack(packId), answers]);
  const known = new Set([...pack.words, ...pack.grammar].map((i) => i.id));
  const rows = all.filter((r) => known.has(r.itemId));
  const now = new Date();
  const weak = weakSpot(rows, now);
  const items = labelItems(rows, now);
  const labels = new Map(items.map((i) => [i.itemId, i.label.label]));
  const pick = focusItems({
    items,
    rows,
    weak: weak?.kind ?? null,
    askable: (kind, ids) => askableIn(pack, kind, ids),
  });

  return {
    weeks: progressWeeks(rows, now),
    weak,
    focus: pick && {
      kind: pick.kind,
      items: pick.itemIds.flatMap((itemId) => {
        const label = labels.get(itemId);

        return label === "due" || label === "learning"
          ? [{ itemId, label }]
          : [];
      }),
    },
  };
}
