/**
 * Unit tests for Arena's deal (#418): each player's challenges, mixed across
 * formats, near their Arena rating, sometimes from their due cards, and
 * never the same item twice in a match.
 *
 *   pnpm test
 */
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { seededRandom } from "@fluency-arcade/core/lib/random";

import { type ArenaPools, dealChallenge, type DealState } from "./arenaDeal.ts";
import type { ChallengeRating } from "./challengeRating.ts";

const words = Array.from({ length: 40 }, (_, i) => `w${String(i)}`);
const gapItems = words.slice(0, 20);
const pools: ArenaPools = {
  words,
  gaps: new Map(gapItems.map((id) => [id, [`g-${id}`]])),
  sentences: new Map(gapItems.slice(10).map((id) => [id, [`s-${id}`]])),
  // w0 and w1 share an answer.
  clashes: (a, b) => [a, b].every((id) => id === "w0" || id === "w1"),
};
/** Word i is rated 800 + 20 i in every word kind; gap items the same. */
const rated = (id: string) => 800 + 20 * Number(id.slice(1));
const ratings: ChallengeRating[] = [
  ...words.flatMap((itemId) =>
    (["toTarget", "toBase", "matchToTarget"] as const).map((promptKind) => ({
      itemId,
      promptKind,
      rating: rated(itemId),
      answers: 0,
    })),
  ),
  ...gapItems.map((itemId) => ({
    itemId,
    promptKind: "gap" as const,
    rating: rated(itemId),
    answers: 0,
  })),
];
const fresh = (over: Partial<DealState> = {}): DealState => ({
  player: 1200,
  due: [],
  used: new Set(),
  previous: null,
  listens: true,
  spike: false,
  ...over,
});
/** Draws past the 1-in-4 missed check (random 0.9 first). */
const notMissed = (seed: string) => {
  const r = seededRandom(seed);
  let first = true;

  return () => {
    if (first) {
      first = false;

      return 0.9;
    }

    return r();
  };
};

describe("dealChallenge", () => {
  it("deals within 150 of the player's Arena rating", () => {
    for (let i = 0; i < 50; i++) {
      const dealt = dealChallenge(
        pools,
        ratings,
        fresh(),
        notMissed(`b${String(i)}`),
      );

      assert.ok(dealt);
      assert.ok(Math.abs(dealt.rating - 1200) <= 150, String(dealt.rating));
    }
  });

  it("deals the nearest challenges when none is within 150", () => {
    const dealt = dealChallenge(
      pools,
      ratings,
      fresh({ player: 2400 }),
      notMissed("far"),
    );

    assert.ok(dealt);
    assert.ok(dealt.rating >= 1540, String(dealt.rating));
  });

  it("never deals an item twice in a match, then runs out", () => {
    const state = fresh();
    const seen: string[] = [];
    const random = seededRandom("run");

    for (;;) {
      const dealt = dealChallenge(pools, ratings, state, random);

      if (!dealt) {
        break;
      }

      for (const id of dealt.itemIds) {
        assert.ok(!seen.includes(id), `${id} dealt twice`);
        seen.push(id);
        state.used.add(id);
      }

      state.previous = dealt.minigame;
    }

    assert.ok(seen.length >= words.length - 2);
  });

  it("mixes formats: never the same one twice in a row", () => {
    const state = fresh();
    const random = seededRandom("mix");
    const formats = new Set<string>();

    for (let i = 0; i < 30; i++) {
      const dealt = dealChallenge(pools, ratings, state, random);

      assert.ok(dealt);
      assert.notEqual(dealt.minigame, state.previous);
      formats.add(dealt.minigame);
      state.previous = dealt.minigame;
    }

    assert.equal(formats.size, 6);
  });

  it("deals Listening only when the browser has a voice for the pack", () => {
    const random = seededRandom("voice");

    for (let i = 0; i < 60; i++) {
      const dealt = dealChallenge(
        pools,
        ratings,
        fresh({ listens: false }),
        random,
      );

      assert.notEqual(dealt?.minigame, "listening");
    }
  });

  it("deals a due card within 300 about one time in four", () => {
    // w30 (1400) is due: outside 150 of 1200, inside 300.
    const due = (["toTarget", "toBase", "matchToTarget"] as const).map(
      (k) => `w30:${k}`,
    );
    const random = seededRandom("missed");
    let hits = 0;

    for (let i = 0; i < 400; i++) {
      const dealt = dealChallenge(pools, ratings, fresh({ due }), random);

      if (dealt?.itemIds.includes("w30")) {
        hits++;
      }
    }

    assert.ok(hits > 60 && hits < 140, `${String(hits)} of 400`);
  });

  it("deals the most at-risk due card first, then the next", () => {
    // Every random draw passes the 1-in-4 check; all four are within 300.
    const due = ["w22:toBase", "w18:gap", "w25:toTarget", "w10:toBase"];
    const state = fresh({ due });
    const dealt = [0, 1].map(() => {
      const challenge = dealChallenge(pools, ratings, state, () => 0);

      for (const id of challenge?.itemIds ?? []) {
        state.used.add(id);
      }

      state.previous = challenge?.minigame ?? null;

      return challenge;
    });

    assert.deepEqual(
      dealt.map((d) => `${d?.itemIds[0] ?? ""}:${d?.promptKind ?? ""}`),
      ["w22:toBase", "w18:gap"],
    );
  });

  it("deals a matching board of 3 pairs that never share an answer", () => {
    const random = seededRandom("board");
    let boards = 0;

    for (let i = 0; i < 200; i++) {
      const dealt = dealChallenge(
        pools,
        ratings,
        fresh({ player: 820, previous: "word-strike" }),
        random,
      );

      if (dealt?.minigame !== "matching-pairs") {
        continue;
      }

      boards++;
      assert.equal(new Set(dealt.itemIds).size, 3);
      assert.ok(
        !(dealt.itemIds.includes("w0") && dealt.itemIds.includes("w1")),
      );
      assert.equal(dealt.promptId, dealt.itemIds.join(","));
      assert.equal(dealt.promptKind, "matchToTarget");
    }

    assert.ok(boards > 0);
  });

  it("asks a gap or a buildable sentence under the item it tests", () => {
    const random = seededRandom("gap");

    for (let i = 0; i < 200; i++) {
      const dealt = dealChallenge(
        pools,
        ratings,
        fresh({ player: 900 }),
        random,
      );

      if (dealt?.minigame === "gap-guard") {
        assert.equal(dealt.promptId, `g-${dealt.itemIds[0] ?? ""}`);
      }

      if (dealt?.minigame === "sentence-building") {
        assert.equal(dealt.promptId, `s-${dealt.itemIds[0] ?? ""}`);
      }
    }
  });

  it("deals a Spike 200 to 300 above the player, never from their due cards", () => {
    // Word i is rated 800 + 20 i: 1100 to 1200 is w15 to w20, in every format.
    const due = (["toTarget", "toBase", "matchToTarget"] as const).map(
      (k) => `w5:${k}`,
    );
    const random = seededRandom("spike");

    for (let i = 0; i < 200; i++) {
      const dealt = dealChallenge(
        pools,
        ratings,
        fresh({ player: 900, due, spike: true }),
        random,
      );

      for (const id of dealt?.itemIds ?? []) {
        assert.ok(
          rated(id) >= 1100 && rated(id) <= 1200,
          `${id} is rated ${String(rated(id))}`,
        );
      }
    }
  });
});
