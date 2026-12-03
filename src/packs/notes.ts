/**
 * Word notes: the checks `pnpm check:packs` runs on a pack's optional
 * `notes.json`, beyond its shape (`wordNotesSchema`), and on its loader.
 * Pure, so the tests share it.
 */

import type { Item, WordNote } from "./types";

/** A note's most characters, so it fits the coach bubble's reserved box. */
const NOTE_MAX = 90;

const segmenter = new Intl.Segmenter(undefined, { granularity: "grapheme" });

/** Characters as the reader sees them (a letter and its accent are one). */
const length = (s: string) => [...segmenter.segment(s.trim())].length;

/**
 * What is wrong with a pack's notes: each names a word item of the pack, at
 * most one note per item, 1 to 90 characters, and no `{` placeholder (a note
 * is said as written).
 */
export function noteProblems(
  notes: readonly WordNote[],
  items: readonly Item[],
): string[] {
  const words = new Set(
    items.filter((i) => i.kind === "word").map((i) => i.id),
  );
  const seen = new Set<string>();
  const problems: string[] = [];

  for (const { itemId, note } of notes) {
    const fail = (problem: string) => {
      problems.push(`notes.json ${itemId}: ${problem}`);
    };
    const chars = length(note);

    if (!words.has(itemId)) {
      fail("not a word item in this pack");
    }

    if (seen.has(itemId)) {
      fail("has two notes");
    }

    seen.add(itemId);

    if (chars < 1 || chars > NOTE_MAX) {
      fail(`a note is 1 to ${NOTE_MAX} characters, this one is ${chars}`);
    }

    if (note.includes("{")) {
      fail("has a { placeholder");
    }
  }

  return problems;
}

/**
 * Whether the loaders' source (`src/server/data/notes.ts`, read as text: it
 * is server-only code, which a script can't import) has this pack's entry.
 */
export const hasNoteLoader = (source: string, packId: string) =>
  source.includes(`"${packId}": async`);
