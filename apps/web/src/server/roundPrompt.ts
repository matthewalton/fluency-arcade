/**
 * Whether a round sent to word history names a real prompt of the pack:
 * plain functions, so they can be tested with `node --test`.
 */
import type { PromptKind } from "@fluency-arcade/core/game/types";

/** Word ids, and the item each gap prompt tests, retired ones included (ids are never reused). */
export interface PackPrompts {
  words: Set<string>;
  gapTests: Map<string, string>;
}

/** A pack's prompts; takes only the ids, so a test can build a pack of them. */
export const packPrompts = (pack: {
  words: readonly { id: string }[];
  gaps: readonly { id: string; tests: string }[];
}): PackPrompts => ({
  words: new Set(pack.words.map((w) => w.id)),
  gapTests: new Map(pack.gaps.map((g) => [g.id, g.tests])),
});

const isWord = (p: PackPrompts, promptId: string, itemId: string) =>
  promptId === itemId && p.words.has(itemId);

const isGap = (p: PackPrompts, promptId: string, itemId: string) =>
  p.gapTests.get(promptId) === itemId;

/**
 * Which items a prompt kind asks: a gap round asks a gap sentence under the
 * item it tests; Typing race types a word as itself or a gap sentence under
 * its item; the rest ask a word as itself (Matching pairs too).
 */
export function kindAsks(kind: PromptKind): "word" | "gap" | "both" {
  switch (kind) {
    case "gap":
      return "gap";
    case "typing":
      return "both";
    case "toTarget":
    case "toBase":
    case "matchToTarget":
    case "matchToBase":
      return "word";

    default: {
      const unhandled: never = kind;

      throw new Error(`Unknown prompt kind ${String(unhandled)}`);
    }
  }
}

/** Whether the round asks a real prompt of the pack in a way its prompt kind can. */
export function namesPrompt(
  p: PackPrompts,
  r: { promptKind: PromptKind; promptId: string; itemId: string },
): boolean {
  const asks = kindAsks(r.promptKind);

  return (
    (asks !== "gap" && isWord(p, r.promptId, r.itemId)) ||
    (asks !== "word" && isGap(p, r.promptId, r.itemId))
  );
}
