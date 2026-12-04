/**
 * Whether a round sent to word history names a real prompt of the pack:
 * plain functions, so they can be tested with `node --test`.
 */
import type { PromptKind } from "../game/types.ts";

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
 * A gap round asks a gap sentence under the item it tests; Typing race types
 * a word as itself or a gap sentence under its item; the rest ask a word as
 * itself (Matching pairs too).
 */
export function namesPrompt(
  p: PackPrompts,
  r: { promptKind: PromptKind; promptId: string; itemId: string },
): boolean {
  switch (r.promptKind) {
    case "gap":
      return isGap(p, r.promptId, r.itemId);
    case "typing":
      return isWord(p, r.promptId, r.itemId) || isGap(p, r.promptId, r.itemId);
    case "toTarget":
    case "toBase":
    case "matchToTarget":
    case "matchToBase":
      return isWord(p, r.promptId, r.itemId);

    default: {
      const unhandled: never = r.promptKind;

      throw new Error(`Unknown prompt kind ${String(unhandled)}`);
    }
  }
}
