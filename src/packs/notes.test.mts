/**
 * Unit tests for the word note checks `pnpm check:packs` runs on a pack's
 * `notes.json`.
 *
 *   pnpm test
 */
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { hasNoteLoader, noteProblems } from "./notes.ts";
import type { Item } from "./types.ts";

const ITEMS: Item[] = [
  { id: "눈.snow", kind: "word", target: "눈", base: ["snow"], tier: 1 },
  { id: "눈.eye", kind: "word", target: "눈", base: ["eye"], tier: 1 },
  { id: "을/를", kind: "grammar", target: "을/를", base: "object", tier: 1 },
];

describe("noteProblems", () => {
  it("passes notes on word items", () => {
    assert.deepEqual(
      noteProblems(
        [
          { itemId: "눈.snow", note: "Not 눈 (eye): this 눈 is snow." },
          { itemId: "눈.eye", note: "Not 눈 (snow): this 눈 is eye." },
        ],
        ITEMS,
      ),
      [],
    );
  });

  it("flags a note on an id that is not an item", () => {
    assert.deepEqual(
      noteProblems([{ itemId: "비.rain", note: "Rain." }], ITEMS),
      ["notes.json 비.rain: not a word item in this pack"],
    );
  });

  it("flags a note on a grammar item", () => {
    assert.deepEqual(
      noteProblems([{ itemId: "을/를", note: "Object." }], ITEMS),
      ["notes.json 을/를: not a word item in this pack"],
    );
  });

  it("flags a second note on the same item", () => {
    assert.deepEqual(
      noteProblems(
        [
          { itemId: "눈.snow", note: "One." },
          { itemId: "눈.snow", note: "Two." },
        ],
        ITEMS,
      ),
      ["notes.json 눈.snow: has two notes"],
    );
  });

  it("flags an empty note and one over 90 characters", () => {
    assert.deepEqual(
      noteProblems(
        [
          { itemId: "눈.snow", note: " " },
          { itemId: "눈.eye", note: "e".repeat(91) },
        ],
        ITEMS,
      ),
      [
        "notes.json 눈.snow: a note is 1 to 90 characters, this one is 0",
        "notes.json 눈.eye: a note is 1 to 90 characters, this one is 91",
      ],
    );
  });

  it("counts characters as the reader sees them", () => {
    // 90 syllables, each a letter and its accent written apart.
    const note = "é".repeat(90);

    assert.deepEqual(noteProblems([{ itemId: "눈.eye", note }], ITEMS), []);
  });

  it("flags a placeholder", () => {
    assert.deepEqual(
      noteProblems([{ itemId: "눈.snow", note: "Not {word}." }], ITEMS),
      ["notes.json 눈.snow: has a { placeholder"],
    );
  });
});

describe("hasNoteLoader", () => {
  const source = `// The "es-en": pack has none yet.
const NOTES = {
  "ko-en": async () => (await import("x.json")).default,
};`;

  it("finds a pack's loader entry", () => {
    assert.equal(hasNoteLoader(source, "ko-en"), true);
  });

  it("doesn't count the pack's id elsewhere, as in a comment", () => {
    assert.equal(hasNoteLoader(source, "es-en"), false);
  });
});
