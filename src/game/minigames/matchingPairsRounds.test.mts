/**
 * Unit tests for Matching pairs' boards, rounds and draw, run against the real packs.
 *
 *   pnpm test
 */
import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { boardFuseMs, fuseForStage, MATCH, MAX_TIER } from "../../config/game.ts";
import { isAcceptedAnswer } from "../../lib/matching.ts";
import { listPacks, loadPack } from "../../packs/index.ts";
import type { MinigameOptions, Round } from "../types.ts";
import { isKindOf, promptKindFor, wayOf } from "./ids.ts";
import { matchPool, pickRound, startMatchDraw } from "./matchingPairsRounds.ts";

const packs = await Promise.all(listPacks().map((m) => loadPack(m.id)));
const optsOf = (direction: MinigameOptions["direction"], difficulty: MinigameOptions["difficulty"] = "normal"): MinigameOptions => ({
  direction,
  difficulty,
});

describe("a Matching pairs board", () => {
  for (const pack of packs) {
    for (const direction of ["toTarget", "toBase"] as const) {
      it(`${pack.meta.id} ${direction}: 6 distinct pairs, 12 tiles, words and meanings in the right languages`, () => {
        const opts = optsOf(direction);
        const round = startMatchDraw(pack, opts, matchPool(pack, opts)).next();
        const board = round.board;
        assert.ok(board);
        assert.equal(board.pairs.length, MATCH.pairsPerBoard);
        assert.equal(board.tiles.length, 2 * MATCH.pairsPerBoard);
        assert.equal(new Set(board.pairs.map((p) => p.itemId)).size, MATCH.pairsPerBoard);
        assert.equal(new Set(board.pairs.map((p) => p.meaning.text)).size, MATCH.pairsPerBoard);
        const [word, meaning] = direction === "toBase" ? [pack.meta.target, pack.meta.base] : [pack.meta.base, pack.meta.target];
        for (const pair of board.pairs) {
          assert.equal(pair.word.lang, word.code);
          assert.equal(pair.meaning.lang, meaning.code);
        }
        assert.equal(round.answerLang.code, meaning.code);
        assert.equal(round.promptKind, promptKindFor("matching-pairs", direction));
      });
    }

    it(`${pack.meta.id}: only words within the difficulty's tiers`, () => {
      for (const difficulty of ["easy", "normal", "hard"] as const) {
        const opts = optsOf("toBase", difficulty);
        const draw = startMatchDraw(pack, opts, matchPool(pack, opts));
        for (let i = 0; i < 12; i++) {
          const round = draw.next();
          assert.ok(round.tier <= MAX_TIER[difficulty]);
        }
      }
    });
  }
});

describe("judging a pairing", () => {
  const pack = packs[0];
  const opts = optsOf("toBase");
  const round = startMatchDraw(pack, opts, matchPool(pack, opts)).next();
  const [a, b] = (round.board?.pairs ?? []) as NonNullable<Round["board"]>["pairs"];
  const judge = (wordItem: string, answer: string) => {
    const asked = pickRound(round, wordItem);
    return isAcceptedAnswer(answer, asked.accepted, pack.matching, asked.answerLang.code);
  };

  it("a word with its own meaning is right", () => assert.ok(judge(a.itemId, a.meaning.text)));
  it("a word with another pair's meaning is wrong", () => assert.ok(!judge(a.itemId, b.meaning.text)));
  it("the picked round is for the word the player started from", () => {
    const asked = pickRound(round, b.itemId);
    assert.equal(asked.itemId, b.itemId);
    assert.equal(asked.promptId, b.itemId);
    assert.equal(asked.tier, b.tier);
    assert.equal(asked.reveal.text, b.meaning.text);
  });
});

describe("the draw", () => {
  const pack = packs[0];
  const opts = optsOf("toBase");

  it("leads with the first pair not locked in, and a right pair leaves the board", () => {
    const draw = startMatchDraw(pack, opts, matchPool(pack, opts));
    const first = draw.next();
    assert.equal(first.board?.locked.length, 0);
    draw.settle?.(first, "correct");
    const second = draw.next();
    assert.deepEqual(second.board?.locked, [first.itemId]);
    assert.notEqual(second.itemId, first.itemId);
    assert.deepEqual(second.board?.tiles, first.board?.tiles);
  });

  it("a wrong pair leaves the board as it was", () => {
    const draw = startMatchDraw(pack, opts, matchPool(pack, opts));
    const first = draw.next();
    draw.settle?.(first, "wrong");
    const again = draw.next();
    assert.equal(again.board?.locked.length, 0);
    assert.equal(again.board?.id, first.board?.id);
  });

  it("a board whose fuse ran out is replaced, and each board has its own id", () => {
    const draw = startMatchDraw(pack, opts, matchPool(pack, opts));
    const first = draw.next();
    draw.settle?.(first, "correct");
    const second = draw.next();
    assert.equal(second.board?.id, first.board?.id);
    draw.settle?.(second, "timeout");
    const third = draw.next();
    assert.notEqual(third.board?.id, first.board?.id);
    assert.equal(third.board?.locked.length, 0);
  });

  it("a cleared board deals a new one", () => {
    const draw = startMatchDraw(pack, opts, matchPool(pack, opts));
    const first = draw.next();
    let round = first;
    for (let i = 0; i < MATCH.pairsPerBoard; i++) {
      draw.settle?.(round, "correct");
      round = draw.next();
    }
    assert.equal(round.board?.locked.length, 0);
    const ids = new Set(first.board?.pairs.map((p) => p.itemId));
    assert.ok(round.board?.pairs.every((p) => !ids.has(p.itemId)));
  });

  it("a practice pool smaller than a board deals a smaller board", () => {
    const words = matchPool(pack, opts).slice(0, 3);
    const board = startMatchDraw(pack, opts, words).next().board;
    assert.equal(board?.pairs.length, 3);
  });
});

describe("prompt kinds", () => {
  it("promptKindFor and wayOf agree", () => {
    for (const minigame of ["word-strike", "gap-guard", "matching-pairs"] as const) {
      for (const direction of ["toTarget", "toBase"] as const) {
        const way = wayOf(promptKindFor(minigame, direction));
        assert.equal(way.minigame, minigame);
        if (minigame !== "gap-guard") assert.equal(way.direction, direction);
      }
    }
  });
});

describe("isKindOf (the server's check of a duel's rounds)", () => {
  it("accepts a kind the minigame asks in the duel's direction", () => {
    assert.ok(isKindOf("word-strike", "toBase", "toBase"));
    assert.ok(isKindOf("matching-pairs", "toTarget", "matchToTarget"));
    assert.ok(isKindOf("gap-guard", null, "gap"));
  });

  it("rejects a missing direction for a minigame that has one, and a direction for one that has none", () => {
    assert.ok(!isKindOf("word-strike", null, "toTarget"));
    assert.ok(!isKindOf("matching-pairs", null, "matchToTarget"));
    assert.ok(!isKindOf("gap-guard", "toTarget", "gap"));
  });

  it("rejects another minigame's kind or direction", () => {
    assert.ok(!isKindOf("matching-pairs", "toBase", "toBase"));
    assert.ok(!isKindOf("word-strike", "toBase", "toTarget"));
  });
});

describe("a board's fuse", () => {
  it("is one fuse for the whole board, shorter each stage down to the floor", () => {
    assert.equal(boardFuseMs(fuseForStage(1), MATCH.pairsPerBoard), 30_000);
    assert.ok(boardFuseMs(fuseForStage(4), MATCH.pairsPerBoard) < boardFuseMs(fuseForStage(1), MATCH.pairsPerBoard));
    assert.equal(boardFuseMs(fuseForStage(99), MATCH.pairsPerBoard), 12_000);
  });
});
