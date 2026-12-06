/**
 * Validates every language pack in `src/packs/` (ADR 0007):
 *
 * - each file matches its schema (`src/packs/schema.ts`), with no unknown
 *   fields, exactly one blank per gap sentence, exactly three different options per
 *   gap and the answer among them;
 * - ids are unique across the whole pack;
 * - every prompt's `tests` names an item (word or grammar), and a prompt that
 *   is still asked doesn't test a retired item;
 * - no word's main meaning is the bare form of another's clarified one
 *   ("to work" next to "to work (function)"): if two words share a meaning
 *   with different senses, both name their sense; the same for target words
 *   ("bat" next to "bat (animal)");
 * - `meta.json` has a flag, every rectangle on its 24 × 16 grid;
 * - an optional `notes.json` passes `noteProblems` (`src/packs/notes.ts`)
 *   and has its loader in `src/server/data/notes.ts`.
 *
 *   pnpm check:packs
 */
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

import { sentenceProblems } from "../src/game/minigames/sentence-building/sentenceBuildingRounds.ts";
import { normalizeAnswer, withoutClarifier } from "../src/lib/matching.ts";
import { askableWords } from "../src/packs/index.ts";
import { hasNoteLoader, noteProblems } from "../src/packs/notes.ts";
import { languagePackSchema, wordNotesSchema } from "../src/packs/schema.ts";
import type { WordItem } from "../src/packs/types.ts";
import { PACKS_DIR, readJson } from "./packJson.mts";

const FILES = [
  "meta",
  "words",
  "grammar",
  "gaps",
  "feedback",
  "matching",
] as const;

// The word note loaders, as text for `hasNoteLoader`.
const NOTE_LOADERS = readFileSync(
  join(import.meta.dirname, "..", "src", "server", "data", "notes.ts"),
  "utf8",
);

// A count, not a flag: TypeScript would read a flag set inside `fail` as never changing.
let failures = 0;
const fail = (pack: string, message: string) => {
  failures += 1;
  console.error(`✗ ${pack}: ${message}`);
};

for (const dir of readdirSync(PACKS_DIR, { withFileTypes: true }).filter((d) =>
  d.isDirectory(),
)) {
  const name = dir.name;
  const raw: Record<string, unknown> = {};

  for (const file of FILES) {
    const path = join(PACKS_DIR, name, `${file}.json`);

    if (existsSync(path)) {
      raw[file] = readJson(path);
    } else {
      fail(name, `missing ${file}.json`);
    }
  }

  const parsed = languagePackSchema.safeParse(raw);

  if (!parsed.success) {
    for (const issue of parsed.error.issues) {
      // A short path leaves `index` undefined.
      const [file, index, ...rest]: (PropertyKey | undefined)[] = issue.path;
      const entry =
        typeof index === "number"
          ? (raw[file as string] as { id?: string }[])[index]
          : undefined;
      const where = [
        `${String(file)}.json`,
        typeof index === "number"
          ? `[${index}]${entry?.id ? ` ${entry.id}` : ""}`
          : index,
        ...rest,
      ]
        .filter((p) => p !== undefined)
        .join(" ");

      fail(name, `${where}: ${issue.message}`);
    }

    continue;
  }

  const pack = parsed.data;

  if (pack.meta.id !== name) {
    fail(name, `meta.json id "${pack.meta.id}" doesn't match the folder name`);
  }

  const seen = new Map<string, string>();
  const entries = [
    ...pack.words.map((e) => ["words", e] as const),
    ...pack.grammar.map((e) => ["grammar", e] as const),
    ...pack.gaps.map((e) => ["gaps", e] as const),
  ];

  for (const [file, e] of entries) {
    const first = seen.get(e.id);

    if (first) {
      fail(name, `duplicate id "${e.id}" in ${first}.json and ${file}.json`);
    } else {
      seen.set(e.id, file);
    }
  }

  const items = new Map([...pack.words, ...pack.grammar].map((i) => [i.id, i]));

  for (const gap of pack.gaps) {
    const item = items.get(gap.tests);

    if (!item) {
      fail(
        name,
        `gaps.json ${gap.id}: tests "${gap.tests}", which is not an item`,
      );
    } else if (item.retired && !gap.retired) {
      fail(name, `gaps.json ${gap.id}: tests retired item "${gap.tests}"`);
    }

    for (const problem of sentenceProblems(gap)) {
      fail(name, `gaps.json ${gap.id}: ${problem}`);
    }
  }

  // Keyed like Word Strike's prompt cards, so "to sleep" and "sleep" stay apart.
  const key = (text: string) =>
    normalizeAnswer(text, pack.matching, pack.meta.base.code, {
      keepWordClassMarkers: true,
    });
  const isBare = (w: WordItem) => withoutClarifier(w.base[0]) === w.base[0];
  const words = askableWords(pack);
  const bare = new Map(words.filter(isBare).map((w) => [key(w.base[0]), w]));

  for (const w of words.filter((w) => !isBare(w))) {
    const other = bare.get(key(withoutClarifier(w.base[0])));

    if (other) {
      fail(
        name,
        `words.json ${other.id}: "${other.base[0]}" needs a clarifier, as ${w.id} is "${w.base[0]}"`,
      );
    }
  }

  // The same for a target word's context: "bat (animal)" beside a bare "bat".
  const targetKey = (text: string) =>
    normalizeAnswer(text, pack.matching, pack.meta.target.code, {
      keepWordClassMarkers: true,
    });
  const plain = new Map(
    words
      .filter((w) => withoutClarifier(w.target) === w.target)
      .map((w) => [targetKey(w.target), w]),
  );

  for (const w of words.filter(
    (w) => withoutClarifier(w.target) !== w.target,
  )) {
    const other = plain.get(targetKey(withoutClarifier(w.target)));

    if (other) {
      fail(
        name,
        `words.json ${other.id}: "${other.target}" needs a clarifier, as ${w.id} is "${w.target}"`,
      );
    }
  }

  const notesPath = join(PACKS_DIR, name, "notes.json");
  const notes = existsSync(notesPath)
    ? wordNotesSchema.safeParse(readJson(notesPath))
    : null;

  if (notes && !notes.success) {
    for (const issue of notes.error.issues) {
      fail(name, `notes.json ${issue.path.join(" ")}: ${issue.message}`);
    }
  } else if (notes) {
    for (const problem of noteProblems(notes.data, [
      ...pack.words,
      ...pack.grammar,
    ])) {
      fail(name, problem);
    }

    if (!hasNoteLoader(NOTE_LOADERS, name)) {
      fail(name, "notes.json has no loader in src/server/data/notes.ts");
    }
  }

  if (failures === 0) {
    console.log(
      `✓ ${name}: ${pack.words.length} words, ${pack.grammar.length} grammar items, ${pack.gaps.length} gaps, ${notes?.data?.length ?? 0} notes`,
    );
  }
}

if (failures > 0) {
  process.exit(1);
}
