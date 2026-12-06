/**
 * Unit tests for Gap Guard's rules: its sample round and its draw, on made-up
 * gap sentences under the Spanish pack's settings.
 *
 *   pnpm test
 */
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { loadPack } from "../../../packs/index.ts";
import type {
  GapPrompt,
  LanguagePack,
  WordItem,
} from "../../../packs/types.ts";
import { buildGapRound, gapGuardRules } from "./gapGuardRounds.ts";

const es = await loadPack("es-en");

const word = (id: string, tier: WordItem["tier"]): WordItem => ({
  kind: "word",
  id,
  tier,
  target: id,
  base: [id],
});

const gap = (id: string, tests: string, answer: string): GapPrompt => ({
  kind: "gap",
  id,
  tests,
  sentence: `Yo ___ ${id}.`,
  translation: `I ${id}.`,
  answer,
  options: [answer, "x", "y"],
});

const easy = gap("g-easy", "easy", "como");
const hard = gap("g-hard", "hard", "bebo");
const pack: LanguagePack = {
  ...es,
  words: [word("easy", 1), word("hard", 3)],
  grammar: [],
  gaps: [easy, hard],
};
const opts = { direction: "toTarget", difficulty: "easy" } as const;

describe("Gap Guard's rules", () => {
  it("shows the pack's first askable gap, options in the pack's order, as the sample round", () => {
    assert.equal(gapGuardRules.id, "gap-guard");
    assert.deepEqual(
      gapGuardRules.sampleRound(pack, opts),
      buildGapRound(pack, easy, easy.options),
    );
  });

  it("deals only the gaps whose tested item is within the difficulty", () => {
    const draw = gapGuardRules.startDraw(pack, opts);
    const dealt = [draw.next(), draw.next(), draw.next()];

    assert.deepEqual(
      dealt.map((r) => r.promptId),
      ["g-easy", "g-easy", "g-easy"],
    );
  });

  it("deals each round's options shuffled, the answer always among them", () => {
    const draw = gapGuardRules.startDraw(pack, {
      direction: "toTarget",
      difficulty: "hard",
    });

    for (let i = 0; i < 20; i++) {
      const round = draw.next();

      assert.deepEqual(round.options?.toSorted(), [
        round.reveal.text,
        "x",
        "y",
      ]);
    }
  });
});
