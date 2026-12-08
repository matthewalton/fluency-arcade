import {
  focusItems,
  type FocusPick,
} from "@fluency-arcade/core/features/wordbook/focusItems";
import type { Label } from "@fluency-arcade/core/features/wordbook/itemLabel";
import {
  type ProgressWeek,
  progressWeeks,
} from "@fluency-arcade/core/features/wordbook/progressWeeks";
import {
  type FocusKind,
  type WeakSpot,
  weakSpot,
} from "@fluency-arcade/core/features/wordbook/weakSpot";
import { labelItems } from "@fluency-arcade/core/features/wordbook/wordbookLabels";
import { gapsByItem } from "@fluency-arcade/core/game/minigames/gap-guard/gapGuardRounds";
import { practiceWords } from "@fluency-arcade/core/game/minigames/word-strike/wordStrikeRounds";
import { askableGaps, loadPack } from "@fluency-arcade/core/packs/index";
import type { LanguagePack } from "@fluency-arcade/core/packs/types";

import { readAnswerRows } from "@/features/study/server/data/due";

import "server-only";

/** A focus item and its label, for its meter. */
type FocusItem = {
  itemId: string;
  label: Extract<Label, "due" | "learning">;
};

/** What FOCUS TODAY and PROGRESS show over the Wordbook's list, besides the label counts the list has. */
export type WordbookBoards = {
  /** PROGRESS's weeks, oldest first; one in the account's first week. */
  weeks: ProgressWeek[];
  /** Null when no prompt kind stands out this week. */
  weak: WeakSpot | null;
  /** Null with nothing DUE or LEARNING. */
  focus: (Omit<FocusPick, "itemIds"> & { items: FocusItem[] }) | null;
};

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
 * them out. The caller has read the session and checked the pack.
 */
export async function readWordbookBoards(
  userId: string,
  packId: string,
): Promise<WordbookBoards> {
  const [pack, all] = await Promise.all([
    loadPack(packId),
    readAnswerRows(userId, packId),
  ]);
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
