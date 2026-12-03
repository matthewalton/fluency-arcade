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
 *   with different senses, both name their sense;
 * - `meta.json` has a flag, every rectangle on its 24 × 16 grid;
 * - every character the pack shows is drawn by its words font or the fill
 *   font (`src/fonts/coverage.json`), so none falls back to a system font;
 * - the fill face's `unicode-range` in `src/fonts/fill.ts` is the fill's
 *   coverage, so it draws every letter it has and none Jua has.
 *
 *   pnpm check:packs
 */
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

import { orderProblems } from "../src/game/minigames/sentenceBuildingRounds.ts";
import { normalizeAnswer, withoutClarifier } from "../src/lib/matching.ts";
import { askableWords } from "../src/packs/index.ts";
import { languagePackSchema } from "../src/packs/schema.ts";
import type { WordItem } from "../src/packs/types.ts";
import {
  coverageSchema,
  cssUnicodeRange,
  textsIn,
  uncoveredCharacters,
} from "./fontCoverage.mts";
import { PACKS_DIR, readJson } from "./packJson.mts";

const FILES = [
  "meta",
  "words",
  "grammar",
  "gaps",
  "feedback",
  "matching",
] as const;

const coverage = coverageSchema.parse(
  readJson(join(import.meta.dirname, "..", "src", "fonts", "coverage.json")),
);

// A count, not a flag: TypeScript would read a flag set inside `fail` as never changing.
let failures = 0;
const fail = (pack: string, message: string) => {
  failures += 1;
  console.error(`✗ ${pack}: ${message}`);
};

// `next/font` needs a literal, so fill.ts can't import the range: compare its source instead.
const fillSource = readFileSync(
  join(import.meta.dirname, "..", "src", "fonts", "fill.ts"),
  "utf8",
);
const fillRange = /prop: "unicode-range",\s*value:\s*"([^"]*)"/.exec(
  fillSource,
)?.[1];

if (fillRange !== cssUnicodeRange(coverage.fill)) {
  fail(
    "src/fonts/fill.ts",
    "the fill's unicode-range differs from coverage.json (run scripts/fontCoverage.py)",
  );
}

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

    for (const problem of orderProblems(gap)) {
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

  const wordsFont = pack.meta.fonts.words.family;
  const wordsCoverage = Object.hasOwn(coverage.words, wordsFont)
    ? coverage.words[wordsFont]
    : undefined;

  if (wordsCoverage) {
    const shown = textsIn([
      pack.words,
      pack.grammar,
      pack.gaps,
      pack.feedback,
      pack.meta.target,
      pack.meta.base,
    ]);
    const missing = uncoveredCharacters(shown, [wordsCoverage, coverage.fill]);

    if (missing.length > 0) {
      fail(
        name,
        `neither ${wordsFont} nor the fill font draws ${missing.map((c) => `"${c}" (U+${(c.codePointAt(0) ?? 0).toString(16).toUpperCase().padStart(4, "0")})`).join(", ")}`,
      );
    }
  } else {
    fail(name, `src/fonts/coverage.json has no coverage for ${wordsFont}`);
  }

  if (failures === 0) {
    console.log(
      `✓ ${name}: ${pack.words.length} words, ${pack.grammar.length} grammar items, ${pack.gaps.length} gaps`,
    );
  }
}

if (failures > 0) {
  process.exit(1);
}
