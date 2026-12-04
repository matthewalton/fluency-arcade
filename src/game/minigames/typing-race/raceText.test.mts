/**
 * Unit tests for Typing race's text: the WORDS and SENTENCES draws, run
 * against the real packs.
 *
 *   pnpm test
 */
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { MAX_TIER } from "../../../config/game.ts";
import { withoutClarifier } from "../../../lib/matching.ts";
import {
  askableGaps,
  itemTier,
  listPacks,
  loadPack,
} from "../../../packs/index.ts";
import { GAP_MARKER } from "../../../packs/types.ts";
import { dealAhead, racePool, startRaceDraw, wordPiece } from "./raceText.ts";

const packs = await Promise.all(listPacks().map((m) => loadPack(m.id)));
/** Packs with gap sentences; one without deals words for SENTENCES (tested below). */
const sentencePacks = packs.filter((p) => askableGaps(p).length > 0);

describe("the WORDS text", () => {
  it("leaves a word's context out of what is typed", async () => {
    const pack = await loadPack("en-ko");
    const bat = pack.words.find((w) => w.target === "bat (animal)");

    assert.ok(bat);
    assert.deepEqual(wordPiece(bat).words, ["bat"]);
  });

  it("is each word's target form, from the difficulty's tiers only", () => {
    for (const pack of packs) {
      const pool = racePool(pack, "words", "easy");

      assert.ok(pool.length > 0, pack.meta.id);

      for (const piece of pool) {
        const word = pack.words.find((w) => w.id === piece.itemId);

        assert.ok(word, piece.itemId);
        assert.equal(piece.promptId, word.id);
        assert.equal(piece.words.join(" "), withoutClarifier(word.target));
        assert.ok(word.tier <= MAX_TIER.easy);
        assert.ok(!word.retired);
      }
    }
  });

  it("skips grammar items", () => {
    for (const pack of packs) {
      const grammar = new Set(pack.grammar.map((g) => g.id));

      assert.ok(
        racePool(pack, "words", "hard").every((p) => !grammar.has(p.itemId)),
      );
    }
  });
});

describe("the SENTENCES text", () => {
  it("is each gap sentence with its gap filled in, split into words", () => {
    for (const pack of sentencePacks) {
      const pool = racePool(pack, "sentences", "hard");

      assert.equal(pool.length, askableGaps(pack).length, pack.meta.id);

      for (const piece of pool) {
        const gap = pack.gaps.find((g) => g.id === piece.promptId);

        assert.ok(gap);
        assert.equal(piece.itemId, gap.tests);
        assert.equal(
          piece.words.join(" "),
          gap.sentence.replace(GAP_MARKER, gap.answer).replace(/\s+/gu, " "),
        );
        assert.ok(piece.words.every((w) => w.length > 0 && !/\s/u.test(w)));
        assert.equal(piece.translation, gap.translation);
      }
    }
  });

  it("counts a sentence as the tier of the item it tests", () => {
    for (const pack of sentencePacks) {
      for (const piece of racePool(pack, "sentences", "easy")) {
        assert.ok(itemTier(pack, piece.itemId) <= MAX_TIER.easy);
      }
    }
  });

  it("falls back to every word when the difficulty has no sentences", () => {
    const pack = { ...packs[0], gaps: [] };

    assert.ok(racePool(pack, "sentences", "easy").length > 0);
    assert.ok(
      racePool(pack, "sentences", "easy").every((p) => p.promptId === p.itemId),
    );
  });
});

describe("the draw", () => {
  it("never deals the same item twice in a row, endlessly", () => {
    const pack = packs[0];
    const draw = startRaceDraw(racePool(pack, "words", "easy"));
    let last = "";

    for (let i = 0; i < 500; i++) {
      const piece = draw.next();

      assert.notEqual(piece.itemId, last);
      last = piece.itemId;
    }
  });

  it("works missed items in early", () => {
    const pack = packs[0];
    const pool = racePool(pack, "words", "hard");
    const missed = pool.slice(-3).map((p) => p.itemId);
    const draw = startRaceDraw(pool);

    draw.workIn(missed);
    const first = Array.from({ length: 9 }, () => draw.next().itemId);

    assert.ok(missed.every((id) => first.includes(id)));
  });

  it("deals pieces until enough words are ahead", () => {
    const draw = startRaceDraw(racePool(packs[0], "sentences", "hard"));
    const pieces = dealAhead(draw, 30);
    const words = pieces.flatMap((p) => p.words).length;

    assert.ok(words >= 30);
    assert.ok(words - (pieces.at(-1)?.words.length ?? 0) < 30);
    assert.deepEqual(dealAhead(draw, 0), []);
  });
});
