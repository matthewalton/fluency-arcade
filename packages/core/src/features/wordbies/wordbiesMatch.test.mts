/**
 * Unit tests for which Wordbie an answer knocks out, and for dealing
 * Wordbies that never share an answer on screen, on made-up words under the
 * Spanish pack's matching.
 *
 *   pnpm test
 */
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { buildRound } from "../../game/minigames/word-strike/wordStrikeRounds.ts";
import type { Direction, Round, RoundDraw } from "../../game/types.ts";
import { loadPack } from "../../packs/index.ts";
import type { LanguagePack, WordItem } from "../../packs/types.ts";
import type { Wordbie } from "./wordbies.ts";
import { dealWordbie, wordbieHit } from "./wordbiesMatch.ts";

const word = (target: string, base: string[]): WordItem => ({
  kind: "word",
  id: target,
  tier: 1,
  target,
  base,
});

const pack: LanguagePack = {
  ...(await loadPack("es-en")),
  words: [
    word("el camino", ["road", "way"]),
    word("la forma", ["way", "shape"]),
    word("la luna", ["moon"]),
    word("la noche", ["night"]),
  ],
};

const roundOf = (target: string, direction: Direction = "toTarget") => {
  const w = pack.words.find((x) => x.target === target);

  if (!w) {
    throw new Error(`No word ${target}`);
  }

  return buildRound(pack, { direction, difficulty: "hard" }, w);
};

let nextId = 1;
const walker = (target: string, spawnAt: number, walkMs = 10_000): Wordbie => ({
  id: nextId++,
  round: roundOf(target),
  spawnAt,
  walkMs,
  tagLevel: 0,
});

/** A draw that deals these rounds in order, then the last one forever. */
const drawOf = (rounds: Round[]): RoundDraw => {
  let i = 0;

  return {
    next: () => rounds[Math.min(i++, rounds.length - 1)],
    workIn: () => {},
  };
};

describe("wordbieHit", () => {
  it("hits the Wordbie whose word the answer translates", () => {
    const moon = walker("la luna", 0);
    const night = walker("la noche", 0);

    assert.equal(wordbieHit(pack, [moon, night], "la noche"), night.id);
  });

  it("takes an answer Word Strike accepts, without its article or capitals", () => {
    const night = walker("la noche", 0);

    assert.equal(wordbieHit(pack, [night], "Noche"), night.id);
  });

  it("hits nothing for an answer no Wordbie accepts", () => {
    assert.equal(wordbieHit(pack, [walker("la luna", 0)], "el sol"), null);
  });

  it("hits the one closest to Stik when several accept the answer", () => {
    const far = walker("la luna", 3_000);
    const near = walker("la luna", 1_000);

    assert.equal(wordbieHit(pack, [far, near], "la luna"), near.id);
  });

  it("measures closeness by arrival, so a faster Wordbie behind can be closer", () => {
    const slow = walker("la luna", 0, 14_000);
    const fast = walker("la luna", 2_000, 6_000);

    assert.equal(wordbieHit(pack, [slow, fast], "la luna"), fast.id);
  });
});

describe("dealWordbie", () => {
  it("deals the draw's next round when nothing on screen clashes", () => {
    const dealt = dealWordbie(pack, drawOf([roundOf("la luna")]), [
      walker("la noche", 0),
    ]);

    assert.equal(dealt?.itemId, "la luna");
  });

  it("never deals an item already on screen", () => {
    const dealt = dealWordbie(
      pack,
      drawOf([roundOf("la luna"), roundOf("la noche")]),
      [walker("la luna", 0)],
    );

    assert.equal(dealt?.itemId, "la noche");
  });

  it("never deals a word that shares an answer with one on screen", () => {
    const dealt = dealWordbie(
      pack,
      drawOf([roundOf("la forma"), roundOf("la luna")]),
      [walker("el camino", 0)],
    );

    assert.equal(dealt?.itemId, "la luna");
  });

  it("deals nothing when every round it draws clashes", () => {
    assert.equal(
      dealWordbie(pack, drawOf([roundOf("la luna")]), [walker("la luna", 0)]),
      null,
    );
  });
});
