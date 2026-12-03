/**
 * Unit tests for Listening's rounds, run against the real packs.
 *
 *   pnpm test
 */
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { RULES } from "../../config/game.ts";
import { isAcceptedAnswer, normalizeAnswer } from "../../lib/matching.ts";
import { askableWords, listPacks, loadPack } from "../../packs/index.ts";
import { buildListeningRound, startListeningDraw } from "./listeningRounds.ts";

const packs = await Promise.all(listPacks().map((m) => loadPack(m.id)));

describe("buildListeningRound", () => {
  for (const pack of packs) {
    it(`${pack.meta.id}: speaks the target word and deals four distinct meanings, one right`, () => {
      for (const word of askableWords(pack)) {
        const round = buildListeningRound(pack, word, true);
        const options = round.options ?? [];
        const lang = round.answerLang.code;

        assert.equal(round.spoken, true);
        assert.equal(round.promptKind, "toBase");
        assert.equal(round.prompt.text, word.target);
        assert.equal(round.prompt.lang, pack.meta.target.code);
        assert.equal(lang, pack.meta.base.code);
        assert.equal(options.length, RULES.choiceOptions, word.id);
        assert.equal(
          new Set(options.map((o) => normalizeAnswer(o, pack.matching, lang)))
            .size,
          options.length,
          `${word.id}: duplicate option`,
        );
        assert.deepEqual(
          options.filter((o) =>
            isAcceptedAnswer(o, round.accepted, pack.matching, lang),
          ),
          [round.reveal.text],
          `${word.id}: a second right option`,
        );
      }
    });
  }
});

describe("startListeningDraw", () => {
  const pack = packs[0];

  it("deals the difficulty's tiers without repeats, always hearing the target word", () => {
    const draw = startListeningDraw(pack, {
      direction: "toTarget",
      difficulty: "easy",
    });
    const dealt = Array.from({ length: 30 }, () => draw.next());

    assert.equal(new Set(dealt.map((r) => r.itemId)).size, 30);
    assert.ok(dealt.every((r) => r.tier === 1));
    assert.ok(dealt.every((r) => r.promptKind === "toBase" && r.spoken));
  });

  it("works missed items in early", () => {
    const missed = askableWords(pack)
      .filter((w) => w.tier === 1)
      .slice(0, 3)
      .map((w) => w.id);
    const draw = startListeningDraw(pack, {
      direction: "toTarget",
      difficulty: "easy",
    });

    draw.workIn(missed);
    const first = Array.from({ length: 9 }, () => draw.next().itemId);

    assert.ok(missed.every((id) => first.includes(id)));
  });
});
