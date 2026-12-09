/**
 * FOCUS TODAY's focus items (#599): the DUE and LEARNING items worth
 * practising today, and the way a practice duel asks them. Picked fresh on
 * each read from the labels and the round log.
 */
import { WORDBOOK } from "../../config/game.ts";
import type { AnswerRow } from "../../game/fsrs/dueCards.ts";
import {
  type Askable,
  lastMissKinds,
  pickWay,
  type PracticePick,
} from "./dueToday.ts";
import { type FocusKind, focusKindOf } from "./weakSpot.ts";
import type { LabelledItem } from "./wordbookLabels.ts";

/** The focus items, in practice order, and the way their practice duel asks them. */
export type FocusPick = PracticePick;

/** DUE first, the lowest recall chance first; then LEARNING, the soonest due first; ties by item id. */
function ranked(items: readonly LabelledItem[]): string[] {
  const due = items.flatMap((i) =>
    i.label.label === "due" ? [{ itemId: i.itemId, by: i.label.recall }] : [],
  );
  const learning = items.flatMap((i) =>
    i.label.label === "learning"
      ? [{ itemId: i.itemId, by: i.label.due.getTime() }]
      : [],
  );
  const sorted = (list: { itemId: string; by: number }[]) =>
    list
      .toSorted((a, b) => a.by - b.by || a.itemId.localeCompare(b.itemId))
      .map((i) => i.itemId);

  return [...sorted(due), ...sorted(learning)];
}

/**
 * The focus items among `items` (labelled from `rows`): up to
 * `WORDBOOK.focusItems` DUE then LEARNING items that `askable` says the
 * way's practice can ask. With a `weak` spot, the way is its kind and only
 * items answered in it count; without one, it is the way the most focus
 * items were last missed in (then the one that picks the most, then the
 * earlier in `FOCUS_KINDS`). Null with nothing DUE or LEARNING.
 */
export function focusItems({
  items,
  rows,
  weak,
  askable,
}: {
  items: readonly LabelledItem[];
  rows: readonly AnswerRow[];
  weak: FocusKind | null;
  askable: Askable;
}): FocusPick | null {
  const candidates = ranked(items);

  if (candidates.length === 0) {
    return null;
  }

  const pickIn = (kind: FocusKind, ids: readonly string[]): FocusPick => {
    const can = new Set(askable(kind, ids));

    return {
      kind,
      itemIds: ids.filter((id) => can.has(id)).slice(0, WORDBOOK.focusItems),
    };
  };

  if (weak) {
    const answeredIn = new Set(
      rows
        .filter((r) => focusKindOf(r.promptKind) === weak)
        .map((r) => r.itemId),
    );

    return pickIn(
      weak,
      candidates.filter((id) => answeredIn.has(id)),
    );
  }

  const missedIn = lastMissKinds(rows);

  return pickWay(
    candidates,
    (id) => missedIn.get(id),
    askable,
    WORDBOOK.focusItems,
  );
}
