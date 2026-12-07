/**
 * Unit tests for Multiple choice's options and draw, run against the real packs.
 *
 *   pnpm test
 */
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { RULES } from "../../../config/game.ts";
import { isAcceptedAnswer, normalizeAnswer } from "../../../lib/matching.ts";
import { askableWords, listPacks, loadPack } from "../../../packs/index.ts";
import type { LanguagePack, WordItem } from "../../../packs/types.ts";
import type { Direction } from "../../types.ts";
import {
  buildChoiceRound,
  distractors,
  multipleChoiceRules,
  startChoiceDraw,
  startChoicePracticeDraw,
} from "./multipleChoiceRounds.ts";

const DIRECTIONS: Direction[] = ["toTarget", "toBase"];
const packs = await Promise.all(listPacks().map((m) => loadPack(m.id)));

function checkRound(
  pack: LanguagePack,
  word: WordItem,
  direction: Direction,
  random: boolean,
) {
  const round = buildChoiceRound(pack, word, direction, random);
  const options = round.options ?? [];
  const lang = round.answerLang.code;
  const label = `${pack.meta.id} ${word.id} ${direction}`;

  assert.equal(options.length, RULES.choiceOptions, label);
  const keys = options.map((o) => normalizeAnswer(o, pack.matching, lang));

  assert.equal(
    new Set(keys).size,
    options.length,
    `${label}: duplicate option`,
  );
  const right = options.filter((o) =>
    isAcceptedAnswer(o, round.accepted, pack.matching, lang),
  );

  assert.deepEqual(
    right,
    [round.reveal.text],
    `${label}: a second right option`,
  );
}

describe("buildChoiceRound", () => {
  for (const pack of packs) {
    it(`${pack.meta.id}: every word has distinct options with exactly one right answer, both ways`, () => {
      for (const word of askableWords(pack)) {
        for (const direction of DIRECTIONS) {
          for (const random of [false, true, true]) {
            checkRound(pack, word, direction, random);
          }
        }
      }
    });
  }

  it("asks the shown item in the direction given", () => {
    const pack = packs[0];
    const word = askableWords(pack)[0];
    const toTarget = buildChoiceRound(pack, word, "toTarget", false);

    assert.equal(toTarget.promptKind, "toTarget");
    assert.equal(toTarget.prompt.text, word.base[0]);
    assert.equal(toTarget.reveal.text, word.target);
    const toBase = buildChoiceRound(pack, word, "toBase", false);

    assert.equal(toBase.promptKind, "toBase");
    assert.equal(toBase.prompt.text, word.target);
    assert.equal(toBase.reveal.text, word.base[0]);
    assert.equal(toBase.itemId, word.id);
  });

  it("keeps the pack's order when not shuffling, right option first", () => {
    const pack = packs[0];
    const round = buildChoiceRound(
      pack,
      askableWords(pack)[0],
      "toTarget",
      false,
    );

    assert.equal(round.options?.[0], round.reveal.text);
  });
});

describe("distractors", () => {
  it("stay in the word's tier where the pack has enough", () => {
    for (const pack of packs) {
      const word = askableWords(pack).find((w) => w.tier === 1);

      assert.ok(word);
      const sameTier = askableWords(pack).filter((w) => w.tier === 1).length;

      if (sameTier < 40) {
        continue;
      }

      assert.ok(
        distractors(
          pack,
          word,
          3,
          Math.random,
          (w) => w.target,
          () => false,
        ).every((d) => d.tier === 1),
      );
    }
  });

  it("check only the candidates they reach, not the whole pack", () => {
    const pack = packs[0];
    let checked = 0;

    distractors(
      pack,
      askableWords(pack)[0],
      3,
      Math.random,
      (w) => w.target,
      () => {
        checked += 1;

        return false;
      },
    );

    assert.ok(checked < 20, `checked ${checked} candidates`);
  });

  it("go to nearby tiers when the tier is too small", () => {
    const pack = packs[0];
    const only = askableWords(pack)
      .filter((w) => w.tier === 1)
      .slice(0, 2);
    const small = {
      ...pack,
      words: pack.words.map((w) =>
        w.tier === 1 && !only.includes(w) ? { ...w, tier: 2 as const } : w,
      ),
    };
    const found = distractors(
      small,
      only[0],
      3,
      Math.random,
      (w) => w.target,
      () => false,
    );

    assert.equal(found.length, 3);
    assert.ok(found.some((d) => d.tier === 2));
  });
});

describe("draws", () => {
  const pack = packs[0];

  it("never deals an item twice before the pool is used up, asking both ways over time", () => {
    const draw = startChoiceDraw(pack, {
      direction: "toTarget",
      difficulty: "easy",
    });
    const dealt = Array.from({ length: 40 }, () => draw.next());

    assert.equal(new Set(dealt.slice(0, 40).map((r) => r.itemId)).size, 40);
    assert.equal(new Set(dealt.map((r) => r.promptKind)).size, 2);
    assert.ok(dealt.every((r) => r.tier === 1));
  });

  it("works missed items in early", () => {
    const words = askableWords(pack).filter((w) => w.tier === 1);
    const missed = words.slice(0, 3).map((w) => w.id);
    const draw = startChoiceDraw(pack, {
      direction: "toTarget",
      difficulty: "easy",
    });

    draw.workIn(missed);
    const first = Array.from({ length: 9 }, () => draw.next().itemId);

    assert.ok(missed.every((id) => first.includes(id)));
  });

  it("deals only the missed items in a practice duel", () => {
    const ids = askableWords(pack)
      .slice(0, 5)
      .map((w) => w.id);
    const draw = startChoicePracticeDraw(pack, ids);
    const dealt = Array.from({ length: 5 }, () => draw.next().itemId);

    assert.deepEqual([...dealt].sort(), [...ids].sort());
  });
});

describe("readings in a choice round", () => {
  const word = (
    id: string,
    target: string,
    base: string[],
    reading?: string,
  ): WordItem => ({ kind: "word", id, tier: 1, target, base, reading });
  const cat = word("cat", "猫", ["cat"], "ねこ");
  const kana = [
    word("dog", "犬", ["dog"], "いぬ"),
    word("this", "これ", ["this"]),
    word("book", "本", ["book"], "ほん"),
  ];
  const pack: LanguagePack = { ...packs[0], words: [cat, ...kana] };

  it("gives each target-language option its reading, none for a kana-only one", () => {
    const round = buildChoiceRound(pack, cat, "toTarget", false);

    assert.deepEqual(round.readings, {
      猫: "ねこ",
      犬: "いぬ",
      本: "ほん",
    });
    assert.equal(round.reveal.reading, "ねこ");
    assert.equal(round.prompt.reading, undefined);
  });

  it("puts the reading on a target-language prompt, with no option readings", () => {
    const round = buildChoiceRound(pack, cat, "toBase", false);

    assert.equal(round.readings, undefined);
    assert.equal(round.prompt.reading, "ねこ");
    assert.equal(round.reveal.reading, undefined);
  });
});

describe("Multiple choice's rules", () => {
  const es = packs.find((p) => p.meta.id === "es-en");

  assert.ok(es);
  const opts = { direction: "toBase", difficulty: "easy" } as const;

  it("samples the pack's first word asked to the target language, the same every time", () => {
    const sample = multipleChoiceRules.sampleRound(es, opts);

    assert.equal(multipleChoiceRules.id, "multiple-choice");
    assert.equal(sample.itemId, askableWords(es)[0].id);
    assert.equal(sample.promptKind, "toTarget");
    assert.deepEqual(multipleChoiceRules.sampleRound(es, opts), sample);
  });

  it("deals four options from the difficulty's tiers", () => {
    const draw = multipleChoiceRules.startDraw(es, opts);

    for (let i = 0; i < 30; i++) {
      const round = draw.next();

      assert.equal(round.tier, 1);
      assert.equal(round.options?.length, RULES.choiceOptions);
    }
  });
});
