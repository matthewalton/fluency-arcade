import {
  answerTimeMs,
  askableIn,
  dueItems,
} from "@fluency-arcade/core/features/wordbook/dueToday";
import { focusItems } from "@fluency-arcade/core/features/wordbook/focusItems";
import { progressWeeks } from "@fluency-arcade/core/features/wordbook/progressWeeks";
import { troubleWords } from "@fluency-arcade/core/features/wordbook/troubleWords";
import { weakSpot } from "@fluency-arcade/core/features/wordbook/weakSpot";
import type {
  AppBoards,
  WordbookBoards,
} from "@fluency-arcade/core/features/wordbook/wordbook";
import { labelItems } from "@fluency-arcade/core/features/wordbook/wordbookLabels";
import type { TimedAnswerRow } from "@fluency-arcade/core/game/fsrs/dueCards";
import { loadPack } from "@fluency-arcade/core/packs/index";
import type { LanguagePack } from "@fluency-arcade/core/packs/types";

import { readAnswerRows } from "@/features/study/server/data/due";

import "server-only";

/**
 * The account's round log in one pack, its labels and its pack: rounds of
 * items the pack doesn't know are left out, as the list leaves them out.
 * `answers` is the log when the caller has already started that read.
 */
async function readLabelled(
  userId: string,
  packId: string,
  answers: Promise<TimedAnswerRow[]> = readAnswerRows(userId, packId),
) {
  const [pack, all] = await Promise.all([loadPack(packId), answers]);
  const known = new Set([...pack.words, ...pack.grammar].map((i) => i.id));
  const rows = all.filter((r) => known.has(r.itemId));
  const now = new Date();

  return { pack, rows, now, items: labelItems(rows, now) };
}

/**
 * FOCUS TODAY and PROGRESS for an account in one pack (#599, #661), for the
 * `/wordbook` page, worked out from its round log on read with the
 * Wordbook's labels: nothing is stored. The caller has read the session and
 * checked the pack.
 */
export async function readWordbookBoards(
  userId: string,
  packId: string,
): Promise<WordbookBoards> {
  const { rows, now, items } = await readLabelled(userId, packId);

  return {
    weeks: progressWeeks(rows, now),
    today:
      items.length === 0
        ? null
        : {
            due: dueItems(items, rows),
            answerMs: answerTimeMs(rows, now),
            trouble: troubleWords(rows),
          },
  };
}

/** The focus items with their labels, for the mobile app's meters. */
function focusOf(
  pack: LanguagePack,
  { rows, items }: Awaited<ReturnType<typeof readLabelled>>,
  weak: AppBoards["weak"],
): AppBoards["focus"] {
  const labels = new Map(items.map((i) => [i.itemId, i.label.label]));
  const pick = focusItems({
    items,
    rows,
    weak: weak?.kind ?? null,
    askable: (kind, ids) => askableIn(pack, kind, ids),
  });

  return (
    pick && {
      kind: pick.kind,
      items: pick.itemIds.flatMap((itemId) => {
        const label = labels.get(itemId);

        return label === "due" || label === "learning"
          ? [{ itemId, label }]
          : [];
      }),
    }
  );
}

/**
 * The mobile app's FOCUS TODAY and PROGRESS, with its focus items and weak
 * spot until it moves to due today and trouble words (#691). `answers` is
 * the round log the caller has already started reading.
 */
export async function readAppBoards(
  userId: string,
  packId: string,
  answers: Promise<TimedAnswerRow[]>,
): Promise<AppBoards> {
  const labelled = await readLabelled(userId, packId, answers);
  const weak = weakSpot(labelled.rows, labelled.now);

  return {
    weeks: progressWeeks(labelled.rows, labelled.now),
    weak,
    focus: focusOf(labelled.pack, labelled, weak),
  };
}
