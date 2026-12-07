/**
 * Unit tests for how Arena builds and judges a dealt challenge (#418).
 *
 *   pnpm test
 */
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { askableGaps, loadPack } from "@fluency-arcade/core/packs/index";

import { arenaRound, judgeArena } from "./arenaRound.ts";

const pack = await loadPack("es-en");
const rank = (option: string) => `rank:${option}`;
const [w1, w2, w3, w4] = pack.words;

describe("arenaRound", () => {
  it("asks a Multiple choice challenge the way round it was dealt", () => {
    for (const promptKind of ["toTarget", "toBase"] as const) {
      const round = arenaRound(
        pack,
        { minigame: "multiple-choice", promptId: w1.id, promptKind },
        rank,
      );

      assert.equal(round.promptKind, promptKind);
      assert.equal(round.options?.length, 4);
    }
  });

  it("asks Word Strike the way round it was dealt", () => {
    const round = arenaRound(
      pack,
      { minigame: "word-strike", promptId: w1.id, promptKind: "toBase" },
      rank,
    );

    assert.equal(round.promptKind, "toBase");
    assert.equal(round.prompt.text, w1.target);
  });

  it("deals a matching board of the dealt words", () => {
    const round = arenaRound(
      pack,
      {
        minigame: "matching-pairs",
        promptId: [w1.id, w2.id, w3.id].join(","),
        promptKind: "matchToTarget",
      },
      rank,
    );

    assert.equal(round.board?.pairs.length, 3);
  });
});

describe("judgeArena", () => {
  it("judges a typed answer strictly", () => {
    const round = arenaRound(
      pack,
      { minigame: "word-strike", promptId: w1.id, promptKind: "toTarget" },
      rank,
    );

    assert.deepEqual(judgeArena(pack, round, rank, w1.target, []), {
      outcome: "correct",
    });
    assert.deepEqual(judgeArena(pack, round, rank, "nope", []), {
      outcome: "wrong",
    });
  });

  it("judges a gap's picked option", () => {
    const gap = askableGaps(pack)[0];
    const round = arenaRound(
      pack,
      { minigame: "gap-guard", promptId: gap.id, promptKind: "gap" },
      rank,
    );

    assert.deepEqual(judgeArena(pack, round, rank, gap.answer, []), {
      outcome: "correct",
    });
  });

  describe("on a matching board", () => {
    const board = arenaRound(
      pack,
      {
        minigame: "matching-pairs",
        promptId: [w1.id, w2.id, w4.id].join(","),
        promptKind: "matchToTarget",
      },
      rank,
    );
    const pair = (id: string) => `rank:${id}:word+rank:${id}:meaning`;

    it("claims a right pair and goes on until all 3 are claimed", () => {
      assert.deepEqual(judgeArena(pack, board, rank, pair(w1.id), []), {
        claimed: [w1.id],
      });
      assert.deepEqual(
        judgeArena(pack, board, rank, pair(w4.id), [w1.id, w2.id]),
        { outcome: "correct", claimed: [w1.id, w2.id, w4.id] },
      );
    });

    it("misses at the first wrong pair", () => {
      assert.deepEqual(
        judgeArena(
          pack,
          board,
          rank,
          `rank:${w1.id}:word+rank:${w2.id}:meaning`,
          [],
        ),
        { outcome: "wrong" },
      );
    });

    it("ignores a pair already claimed", () => {
      assert.equal(judgeArena(pack, board, rank, pair(w1.id), [w1.id]), null);
    });
  });
});
