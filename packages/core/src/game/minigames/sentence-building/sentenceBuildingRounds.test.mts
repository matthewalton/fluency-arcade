/**
 * Unit tests for Sentence building's rounds and order check, run against the real packs.
 *
 *   pnpm test
 */
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { MAX_TIER, RULES } from "../../../config/game.ts";
import { isAcceptedAnswer } from "../../../lib/matching.ts";
import { listPacks, loadPack } from "../../../packs/index.ts";
import type { GapPrompt } from "../../../packs/types.ts";
import { isKindOf, promptKindFor, wayOf } from "../shared/ids.ts";
import {
  buildableGaps,
  buildSentenceRound,
  builtSentence,
  fullSentence,
  isBuildable,
  sampleSentenceRound,
  sentenceBuildingRules,
  sentencePool,
  sentenceProblems,
  sentencesByItem,
  sentenceWords,
  shuffleTiles,
  startSentenceDraw,
  startSentencePracticeDraw,
} from "./sentenceBuildingRounds.ts";

/** Packs with gap sentences: Sentence building isn't offered for one without (`Minigame.hasContent`). */
const packs = (
  await Promise.all(listPacks().map((m) => loadPack(m.id)))
).filter((p) => p.gaps.length > 0);
const gap = (
  sentence: string,
  answer: string,
  orders?: string[],
  keepCapital?: true,
): GapPrompt =>
  ({
    id: "g",
    tests: packs[0].words[0].id,
    sentence,
    answer,
    translation: "t",
    options: [answer],
    orders,
    keepCapital,
  }) as GapPrompt;
/** A gap whose sentence has no spaces, split into tiles by hand. */
const tiledGap = (
  sentence: string,
  answer: string,
  tiles: string[],
  orders?: string[],
): GapPrompt => ({ ...gap(sentence, answer, orders), tiles });

describe("tiles", () => {
  const tiles = (g: GapPrompt) =>
    buildSentenceRound(packs[0], g, false).options;

  it("show bare words: no opening or final punctuation, and the first word lower-case", () => {
    assert.deepEqual(tiles(gap("¿Hay un hotel en la ___?", "ciudad")), [
      "hay",
      "un",
      "hotel",
      "en",
      "la",
      "ciudad",
    ]);
    assert.deepEqual(tiles(gap("Rano śpiewają ___!", "ptaki")), [
      "rano",
      "śpiewają",
      "ptaki",
    ]);
  });

  it("keep punctuation inside the sentence on its word", () => {
    assert.deepEqual(tiles(gap("Tak, on ___ l'œuf…", "mange")), [
      "tak,",
      "on",
      "mange",
      "l'œuf",
    ]);
  });

  it("keep the first word's capital when the sentence starts with a name", () => {
    assert.deepEqual(tiles(gap("Ana come ___.", "pan", undefined, true)), [
      "Ana",
      "come",
      "pan",
    ]);
  });
});

describe("the board's sentence", () => {
  const board = (g: GapPrompt, placed: number[]) =>
    builtSentence(buildSentenceRound(packs[0], g, false), placed);

  it("adds the opening and final punctuation and capitalises whichever word is placed first", () => {
    const g = gap("¿Hay un hotel en la ___?", "ciudad");

    assert.equal(board(g, [0, 1, 2, 3, 4, 5]), "¿Hay un hotel en la ciudad?");
    assert.equal(board(g, [3, 4, 5, 0, 1, 2]), "¿En la ciudad hay un hotel?");
  });

  it("keeps a name's capital wherever it is placed", () => {
    assert.equal(
      board(gap("Ana come ___.", "pan", undefined, true), [2, 1, 0]),
      "Pan come Ana.",
    );
  });
});

describe("a sentence split into tiles by hand", () => {
  const round = (g: GapPrompt) => buildSentenceRound(packs[0], g, false);

  it("deals the listed tiles, without the opening and final punctuation", () => {
    assert.deepEqual(
      round(
        tiledGap("私___学生です。", "は", ["私", "は", "学生", "です", "。"]),
      ).options,
      ["私", "は", "学生", "です"],
    );
    assert.deepEqual(
      round(
        tiledGap("「猫___好きです。」", "が", [
          "「猫",
          "が",
          "好き",
          "です。」",
        ]),
      ).options,
      ["猫", "が", "好き", "です"],
    );
  });

  it("joins the placed tiles without spaces, inside the punctuation", () => {
    const r = round(
      tiledGap("私___学生です。", "は", ["私", "は", "学生", "です。"]),
    );

    assert.equal(builtSentence(r, [0, 1, 2, 3]), "私は学生です。");
    assert.equal(builtSentence(r, [2, 1, 0, 3]), "学生は私です。");
  });

  it("accepts the sentence and its listed orders built from the tiles", () => {
    const g = tiledGap(
      "毎朝コーヒー___飲みます。",
      "を",
      ["毎朝", "コーヒー", "を", "飲みます。"],
      ["コーヒーを毎朝飲みます。"],
    );
    const r = round(g);
    const isRight = (placed: number[]) =>
      isAcceptedAnswer(
        builtSentence(r, placed),
        r.accepted,
        packs[0].matching,
        packs[0].meta.target.code,
      );

    assert.ok(isRight([0, 1, 2, 3]));
    assert.ok(isRight([1, 2, 0, 3]));
    assert.ok(!isRight([2, 1, 0, 3]));
  });

  it("counts its tiles for the length filter", () => {
    assert.equal(isBuildable(tiledGap("a___", "b", ["a", "b"])), false);
    assert.equal(
      isBuildable(tiledGap("a___c。", "b", ["a", "b", "c", "。"])),
      true,
    );
  });
});

describe("splitting a sentence", () => {
  it("fills the blank with the answer and splits on spaces, punctuation staying on its word", () => {
    const g = gap("El perro ___ negro.", "es");

    assert.equal(fullSentence(g), "El perro es negro.");
    assert.deepEqual(sentenceWords(g), ["El", "perro", "es", "negro."]);
  });

  it("ignores doubled spaces", () => {
    assert.deepEqual(sentenceWords(gap("a  b ___", "c")), ["a", "b", "c"]);
  });
});

describe("the length filter", () => {
  const words = (n: number) =>
    Array.from({ length: n }, (_, i) => `w${i}`).join(" ");

  it("keeps 3 to 8 words and skips the rest", () => {
    for (const [n, ok] of [
      [2, false],
      [3, true],
      [8, true],
      [9, false],
    ] as const) {
      assert.equal(
        isBuildable(gap(`${words(n - 1)} ___`, "x")),
        ok,
        `${n} words`,
      );
    }
  });

  for (const pack of packs) {
    it(`${pack.meta.id}: has sentences, all within ${RULES.sentenceWords.min} to ${RULES.sentenceWords.max} words`, () => {
      const gaps = buildableGaps(pack);

      assert.ok(gaps.length > 0);

      for (const g of gaps) {
        const n = buildSentenceRound(pack, g, false).options?.length ?? 0;

        assert.ok(
          n >= RULES.sentenceWords.min && n <= RULES.sentenceWords.max,
          g.id,
        );
      }
    });
  }
});

describe("the order check", () => {
  for (const pack of packs) {
    const { matching, meta } = pack;

    it(`${pack.meta.id}: the sentence's own order is right, a swap of different words is wrong`, () => {
      for (const g of buildableGaps(pack)) {
        const round = buildSentenceRound(pack, g, false);
        const tiles = round.options as string[];
        const inOrder = tiles.map((_, i) => i);

        assert.ok(
          isAcceptedAnswer(
            builtSentence(round, inOrder),
            round.accepted,
            matching,
            meta.target.code,
          ),
          g.id,
        );
        const swapped = [inOrder[1], inOrder[0], ...inOrder.slice(2)];

        // Words that differ only by case read the same to the matching, so
        // swapping them is no mistake, and neither is a swap that makes a
        // listed order.
        if (
          tiles[0].toLowerCase() !== tiles[1].toLowerCase() &&
          !g.orders?.includes(builtSentence(round, swapped))
        ) {
          assert.ok(
            !isAcceptedAnswer(
              builtSentence(round, swapped),
              round.accepted,
              matching,
              meta.target.code,
            ),
            g.id,
          );
        }
      }
    });
  }

  it("identical duplicate words are interchangeable", () => {
    const pack = packs[0];
    const round = buildSentenceRound(
      pack,
      gap("la casa y la ___ azul", "luz"),
      false,
    );

    assert.deepEqual(round.options, ["la", "casa", "y", "la", "luz", "azul"]);
    // The second "la" placed before the first reads the same sentence.
    const given = builtSentence(round, [3, 1, 2, 0, 4, 5]);

    assert.equal(given, "La casa y la luz azul");
    assert.ok(
      isAcceptedAnswer(
        given,
        round.accepted,
        pack.matching,
        pack.meta.target.code,
      ),
    );
  });

  it("an unfinished or reordered sentence is wrong", () => {
    const pack = packs[0];
    const round = buildSentenceRound(
      pack,
      gap("El perro ___ negro.", "es"),
      false,
    );

    assert.ok(
      !isAcceptedAnswer(
        builtSentence(round, [0, 1, 2]),
        round.accepted,
        pack.matching,
        pack.meta.target.code,
      ),
    );
    assert.ok(
      !isAcceptedAnswer(
        builtSentence(round, [1, 0, 2, 3]),
        round.accepted,
        pack.matching,
        pack.meta.target.code,
      ),
    );
  });
});

describe("a round", () => {
  for (const pack of packs) {
    it(`${pack.meta.id}: the base line is the prompt, tiles are the shuffled words, the reveal is the sentence`, () => {
      const draw = startSentenceDraw(pack, {
        direction: "toTarget",
        difficulty: "hard",
      });

      for (let i = 0; i < 20; i++) {
        const round = draw.next();
        const tiles = round.options as string[];
        const g = pack.gaps.find((x) => x.id === round.promptId) as GapPrompt;
        const inOrder = buildSentenceRound(pack, g, false).options as string[];

        assert.equal(round.prompt.lang, pack.meta.base.code);
        assert.equal(round.reveal.lang, pack.meta.target.code);
        assert.equal(round.reveal.text, fullSentence(g));
        assert.equal(round.promptKind, "gap");
        assert.deepEqual([...tiles].sort(), [...inOrder].sort());
        const sorted = new Set(tiles).size > 1;

        assert.ok(
          !sorted || tiles.join(" ") !== inOrder.join(" "),
          "tiles start out of order",
        );
      }
    });

    it(`${pack.meta.id}: only sentences within the difficulty's tiers`, () => {
      for (const difficulty of ["easy", "normal", "hard"] as const) {
        const draw = startSentenceDraw(pack, {
          direction: "toTarget",
          difficulty,
        });

        for (let i = 0; i < 20; i++) {
          assert.ok(draw.next().tier <= MAX_TIER[difficulty]);
        }

        assert.ok(sentencePool(pack, difficulty).every((g) => isBuildable(g)));
      }
    });
  }

  it("shuffleTiles never returns the sentence order unless all words are alike", () => {
    for (let i = 0; i < 50; i++) {
      assert.notDeepEqual(shuffleTiles(["a", "b", "c"]), ["a", "b", "c"]);
    }

    assert.deepEqual(shuffleTiles(["a", "a", "a"]), ["a", "a", "a"]);
  });
});

describe("a practice duel", () => {
  for (const pack of packs) {
    it(`${pack.meta.id}: deals the missed items' sentences, each once before any repeats`, () => {
      const byItem = sentencesByItem(pack);
      const ids = [...byItem.keys()].slice(0, 5);
      const draw = startSentencePracticeDraw(pack, ids);
      const dealt = Array.from(
        { length: ids.length },
        () => draw.next().itemId,
      );

      assert.deepEqual([...dealt].sort(), [...ids].sort());
    });
  }
});

describe("history", () => {
  it("rounds count under the gap kind, with no direction", () => {
    assert.equal(promptKindFor("sentence-building", "toTarget"), "gap");
    assert.ok(isKindOf("sentence-building", null, "gap"));
    assert.ok(!isKindOf("sentence-building", "toTarget", "gap"));
    assert.equal(wayOf("gap").minigame, "gap-guard");
  });
});

describe("other word orders", () => {
  const pack = packs[0];
  const { matching, meta } = pack;
  const birds = gap("Rano śpiewają ___.", "ptaki", ["Ptaki śpiewają rano."]);
  const isRight = (g: GapPrompt, placed: number[]) => {
    const round = buildSentenceRound(pack, g, false);

    return isAcceptedAnswer(
      builtSentence(round, placed),
      round.accepted,
      matching,
      meta.target.code,
    );
  };

  it("accepts a listed order as the board spells it", () => {
    assert.ok(isRight(birds, [0, 1, 2]));
    assert.ok(isRight(birds, [2, 1, 0]));
  });

  it("rejects an order that isn't listed", () => {
    assert.ok(!isRight(birds, [1, 0, 2]));
  });

  it("deals the same tiles as without orders", () => {
    assert.deepEqual(
      buildSentenceRound(pack, birds, false).options,
      buildSentenceRound(pack, gap("Rano śpiewają ___.", "ptaki"), false)
        .options,
    );
  });

  it("accepts an order inside the opening and final punctuation", () => {
    const g = gap("¿Hay un hotel en la ___?", "ciudad", [
      "¿En la ciudad hay un hotel?",
    ]);

    assert.ok(isRight(g, [3, 4, 5, 0, 1, 2]));
  });

  it("keeps a word's inner punctuation on it", () => {
    const g = gap("Tak, on ___ dziś.", "pracuje", ["Tak, dziś on pracuje."]);

    assert.ok(isRight(g, [0, 3, 1, 2]));
    assert.ok(!isRight(g, [3, 0, 1, 2]));
  });

  it("accepts an order that moves a name away from the start", () => {
    const g = gap("Ana come ___.", "pan", ["Pan come Ana."], true);

    assert.ok(isRight(g, [2, 1, 0]));
  });
});

describe("checking a sentence's keepCapital", () => {
  it("passes keepCapital on a sentence whose first word has a capital", () => {
    assert.deepEqual(
      sentenceProblems(gap("¿Ana come ___?", "pan", undefined, true)),
      [],
    );
  });

  it("flags keepCapital on a sentence whose first word has no capital", () => {
    assert.equal(
      sentenceProblems(gap("밥을 ___.", "먹어요", undefined, true)).length,
      1,
    );
    assert.equal(
      sentenceProblems(gap("ana come ___.", "pan", undefined, true)).length,
      1,
    );
  });

  it("flags an order that moves a name from the start without keepCapital", () => {
    assert.equal(
      sentenceProblems(gap("Ana come ___.", "pan", ["Pan come Ana."])).length,
      1,
    );
  });
});

describe("checking a sentence's orders", () => {
  const check = (orders: string[]) =>
    sentenceProblems(gap("Rano śpiewają ___.", "ptaki", orders));

  it("passes orders of the same words, capitals and final punctuation following the main sentence", () => {
    assert.deepEqual(check([]), []);
    assert.deepEqual(
      check(["Ptaki śpiewają rano.", "Ptaki rano śpiewają."]),
      [],
    );
  });

  it("flags an order with other words", () => {
    assert.equal(check(["Ptak śpiewa rano."]).length, 1);
    assert.equal(check(["Ptaki śpiewają rano rano."]).length, 1);
    assert.equal(check(["Ptaki śpiewają."]).length, 1);
  });

  it("flags an order that is the main sentence or repeats another", () => {
    assert.equal(check(["Rano śpiewają ptaki."]).length, 1);
    assert.equal(check(["rano śpiewają ptaki."]).length, 1);
    assert.equal(
      check(["Ptaki śpiewają rano.", "Ptaki śpiewają rano."]).length,
      1,
    );
  });

  it("flags an order with other opening punctuation", () => {
    const g = (orders: string[]) =>
      sentenceProblems(gap("¿Hay un hotel en la ___?", "ciudad", orders));

    assert.deepEqual(g(["¿En la ciudad hay un hotel?"]), []);
    assert.equal(g(["En la ciudad hay un hotel?"]).length, 1);
    assert.equal(g(["¡En la ciudad hay un hotel?"]).length, 1);
  });

  it("flags an order with other final punctuation", () => {
    assert.equal(check(["Ptaki śpiewają rano!"]).length, 1);
    assert.equal(check(["Ptaki śpiewają rano"]).length, 1);
  });

  it("flags tiles that don't join to the filled sentence", () => {
    const check = (tiles: string[]) =>
      sentenceProblems(tiledGap("私___学生です。", "は", tiles));

    assert.deepEqual(check(["私", "は", "学生", "です", "。"]), []);
    assert.equal(check(["私", "は", "学生", "です"]).length, 1);
    assert.equal(check(["私", "は", "学生", "だ。"]).length, 1);
  });

  it("passes orders made of the same tiles, and flags any other", () => {
    const check = (orders: string[]) =>
      sentenceProblems(
        tiledGap(
          "毎朝コーヒー___飲みます。",
          "を",
          ["毎朝", "コーヒー", "を", "飲みます。"],
          orders,
        ),
      );

    assert.deepEqual(check(["コーヒーを毎朝飲みます。"]), []);
    assert.equal(check(["コーヒーを毎晩飲みます。"]).length, 1);
    assert.equal(check(["コーヒーを飲みます。"]).length, 1);
    assert.equal(check(["毎朝コーヒーを飲みます。"]).length, 1);
    assert.equal(check(["コーヒーを毎朝飲みます！"]).length, 1);
  });

  for (const p of packs) {
    it(`${p.meta.id}: every listed order passes`, () => {
      for (const g of p.gaps) {
        assert.deepEqual(sentenceProblems(g), [], g.id);
      }
    });
  }
});

describe("Sentence building's rules", () => {
  const es = packs.find((p) => p.meta.id === "es-en");

  assert.ok(es);
  const opts = { direction: "toTarget", difficulty: "easy" } as const;

  it("samples the pack's shortest buildable sentence, its tiles in its own order", () => {
    const sample = sentenceBuildingRules.sampleRound(es, opts);

    assert.equal(sentenceBuildingRules.id, "sentence-building");
    assert.deepEqual(sample, sampleSentenceRound(es));
  });

  it("deals sentences of the difficulty's tiers, as tiles", () => {
    const draw = sentenceBuildingRules.startDraw(es, opts);

    for (let i = 0; i < 20; i++) {
      const round = draw.next();

      assert.equal(round.tier, 1);
      assert.ok((round.options?.length ?? 0) >= 3);
    }
  });
});
