/**
 * Unit tests for Sentence building's rounds and order check, run against the real packs.
 *
 *   pnpm test
 */
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { MAX_TIER, RULES } from "../../config/game.ts";
import { isAcceptedAnswer } from "../../lib/matching.ts";
import { listPacks, loadPack } from "../../packs/index.ts";
import type { GapPrompt } from "../../packs/types.ts";
import { isKindOf, promptKindFor, wayOf } from "./ids.ts";
import {
  buildableGaps,
  buildSentenceRound,
  builtSentence,
  fullSentence,
  isBuildable,
  orderProblems,
  sentencePool,
  sentencesByItem,
  sentenceWords,
  shuffleTiles,
  startSentenceDraw,
  startSentencePracticeDraw,
  writtenOrder,
} from "./sentenceBuildingRounds.ts";

/** Packs with gap sentences: Sentence building isn't offered for one without (`Minigame.hasContent`). */
const packs = (
  await Promise.all(listPacks().map((m) => loadPack(m.id)))
).filter((p) => p.gaps.length > 0);
const gap = (sentence: string, answer: string, orders?: string[]): GapPrompt =>
  ({
    id: "g",
    tests: packs[0].words[0].id,
    sentence,
    answer,
    translation: "t",
    options: [answer],
    orders,
  }) as GapPrompt;

describe("splitting a sentence", () => {
  it("fills the blank with the answer and splits on spaces, punctuation staying on its word", () => {
    const g = gap("El perro ___ negro.", "es");

    assert.equal(fullSentence(g), "El perro es negro.");
    assert.deepEqual(sentenceWords(fullSentence(g)), [
      "El",
      "perro",
      "es",
      "negro.",
    ]);
  });

  it("ignores doubled spaces", () => {
    assert.deepEqual(sentenceWords("a  b c"), ["a", "b", "c"]);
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
        const n = sentenceWords(fullSentence(g)).length;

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
            builtSentence(tiles, inOrder),
            round.accepted,
            matching,
            meta.target.code,
          ),
          g.id,
        );
        const swapped = [inOrder[1], inOrder[0], ...inOrder.slice(2)];

        // Words that differ only by case read the same to the matching, so swapping them is no mistake.
        if (tiles[0].toLowerCase() !== tiles[1].toLowerCase()) {
          assert.ok(
            !isAcceptedAnswer(
              builtSentence(tiles, swapped),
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
    const tiles = round.options as string[];

    assert.deepEqual(tiles, ["la", "casa", "y", "la", "luz", "azul"]);
    // The second "la" placed before the first reads the same sentence.
    const given = builtSentence(tiles, [3, 1, 2, 0, 4, 5]);

    assert.equal(given, "la casa y la luz azul");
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
    const tiles = round.options as string[];

    assert.ok(
      !isAcceptedAnswer(
        builtSentence(tiles, [0, 1, 2]),
        round.accepted,
        pack.matching,
        pack.meta.target.code,
      ),
    );
    assert.ok(
      !isAcceptedAnswer(
        builtSentence(tiles, [1, 0, 2, 3]),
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

        assert.equal(round.prompt.lang, pack.meta.base.code);
        assert.equal(round.reveal.lang, pack.meta.target.code);
        assert.equal(round.promptKind, "gap");
        assert.equal(
          tiles.join(" ").split(" ").sort().join(" "),
          round.reveal.text.split(" ").sort().join(" "),
        );
        const sorted = new Set(tiles).size > 1;

        assert.ok(
          !sorted || tiles.join(" ") !== round.reveal.text,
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
  const isRight = (g: GapPrompt, built: string) =>
    isAcceptedAnswer(
      built,
      buildSentenceRound(pack, g, false).accepted,
      matching,
      meta.target.code,
    );

  it("accepts a listed order as the tiles spell it, punctuation staying on its tile", () => {
    assert.ok(isRight(birds, "Rano śpiewają ptaki."));
    assert.ok(isRight(birds, "ptaki. śpiewają Rano"));
  });

  it("rejects an order that isn't listed", () => {
    assert.ok(!isRight(birds, "śpiewają Rano ptaki."));
    assert.ok(!isRight(birds, "śpiewają ptaki. Rano"));
  });

  it("deals the same tiles as without orders", () => {
    assert.deepEqual(
      buildSentenceRound(pack, birds, false).options,
      buildSentenceRound(pack, gap("Rano śpiewają ___.", "ptaki"), false)
        .options,
    );
  });

  it("writes a listed order the way its entry does, and nothing for the main order", () => {
    assert.equal(
      writtenOrder(birds, "ptaki. śpiewają Rano"),
      "Ptaki śpiewają rano.",
    );
    assert.equal(writtenOrder(birds, "Rano śpiewają ptaki."), undefined);
    assert.equal(writtenOrder(birds, "śpiewają Rano ptaki."), undefined);
  });

  it("keeps opening punctuation on its tile, as the final one", () => {
    const g = gap("¿Hay un hotel en la ___?", "ciudad", [
      "¿En la ciudad hay un hotel?",
    ]);

    assert.ok(isRight(g, "en la ciudad? ¿Hay un hotel"));
    assert.equal(
      writtenOrder(g, "en la ciudad? ¿Hay un hotel"),
      "¿En la ciudad hay un hotel?",
    );
  });

  it("keeps a word's inner punctuation on it", () => {
    const g = gap("Tak, on ___ dziś.", "pracuje", ["Tak, dziś on pracuje."]);

    assert.ok(!isRight(g, "Tak, dziś on pracuje."));
    assert.ok(isRight(g, "Tak, dziś. on pracuje"));
  });
});

describe("checking a sentence's orders", () => {
  const check = (orders: string[]) =>
    orderProblems(gap("Rano śpiewają ___.", "ptaki", orders));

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
      orderProblems(gap("¿Hay un hotel en la ___?", "ciudad", orders));

    assert.deepEqual(g(["¿En la ciudad hay un hotel?"]), []);
    assert.equal(g(["En la ciudad hay un hotel?"]).length, 1);
    assert.equal(g(["¡En la ciudad hay un hotel?"]).length, 1);
  });

  it("flags an order with other final punctuation", () => {
    assert.equal(check(["Ptaki śpiewają rano!"]).length, 1);
    assert.equal(check(["Ptaki śpiewają rano"]).length, 1);
  });

  for (const p of packs) {
    it(`${p.meta.id}: every listed order passes`, () => {
      for (const g of p.gaps) {
        assert.deepEqual(orderProblems(g), [], g.id);
      }
    });
  }
});
