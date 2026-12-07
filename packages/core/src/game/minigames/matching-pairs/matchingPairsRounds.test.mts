/**
 * Unit tests for Matching pairs' boards, rounds and draw, run against the real packs.
 *
 *   pnpm test
 */
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  boardFuseMs,
  fuseForStage,
  MATCH,
  MAX_TIER,
} from "../../../config/game.ts";
import { isAcceptedAnswer } from "../../../lib/matching.ts";
import { listPacks, loadPack } from "../../../packs/index.ts";
import type { LanguagePack, WordItem } from "../../../packs/types.ts";
import { pickRound } from "../../matchBoard.ts";
import type { MatchBoard, MinigameOptions, RoundDraw } from "../../types.ts";
import {
  isKindOf,
  promptKindFor,
  recordedDirection,
  wayOf,
} from "../shared/ids.ts";
import { sameAnswer } from "../shared/sameAnswer.ts";
import {
  matchingPairsRules,
  matchPool,
  pairOf,
  sampleBoard,
  startMatchDraw,
} from "./matchingPairsRounds.ts";

const packs = await Promise.all(listPacks().map((m) => loadPack(m.id)));
const optsOf = (
  direction: MinigameOptions["direction"],
  difficulty: MinigameOptions["difficulty"] = "normal",
): MinigameOptions => ({
  direction,
  difficulty,
});

describe("a Matching pairs board", () => {
  for (const pack of packs) {
    // Matching pairs has no direction: a direction left over from Word Strike changes nothing.
    for (const direction of ["toTarget", "toBase"] as const) {
      it(`${pack.meta.id} ${direction}: 6 distinct pairs, 12 tiles, base words on the word tiles and target meanings`, () => {
        const opts = optsOf(direction);
        const round = startMatchDraw(pack, matchPool(pack, opts)).next();
        const board = round.board;

        assert.ok(board);
        assert.equal(board.pairs.length, MATCH.pairsPerBoard);
        assert.equal(board.tiles.length, 2 * MATCH.pairsPerBoard);
        assert.equal(
          new Set(board.pairs.map((p) => p.itemId)).size,
          MATCH.pairsPerBoard,
        );
        assert.equal(
          new Set(board.pairs.map((p) => p.meaning.text)).size,
          MATCH.pairsPerBoard,
        );

        for (const pair of board.pairs) {
          assert.equal(pair.word.lang, pack.meta.base.code);
          assert.equal(pair.meaning.lang, pack.meta.target.code);
        }

        assert.equal(round.answerLang.code, pack.meta.target.code);
        assert.equal(round.promptKind, "matchToTarget");
      });
    }

    it(`${pack.meta.id}: only words within the difficulty's tiers`, () => {
      for (const difficulty of ["easy", "normal", "hard"] as const) {
        const opts = optsOf("toBase", difficulty);
        const draw = startMatchDraw(pack, matchPool(pack, opts));

        for (let i = 0; i < 12; i++) {
          const round = draw.next();

          assert.ok(round.tier <= MAX_TIER[difficulty]);
        }
      }
    });
  }
});

/** No two words of the board are the same answer, in meaning or in target form. */
function assertNoClash(pack: LanguagePack, board: MatchBoard) {
  const words = board.pairs.map(
    (p) => pack.words.find((w) => w.id === p.itemId) as WordItem,
  );

  words.forEach((a, i) => {
    for (const b of words.slice(i + 1)) {
      assert.ok(
        !sameAnswer(pack, a, b),
        `${a.target} and ${b.target} on one board`,
      );
    }
  });
}

/** Clears the board the draw is on and returns it. */
function clearBoard(draw: RoundDraw): MatchBoard {
  const board = draw.next().board as MatchBoard;

  for (let i = 0; i < board.pairs.length; i++) {
    draw.settle?.(draw.next(), "correct");
  }

  return board;
}

describe("words that are the same answer", () => {
  for (const pack of packs) {
    it(`${pack.meta.id}: never share a dealt board, which still holds 6 pairs`, () => {
      for (const direction of ["toTarget", "toBase"] as const) {
        const opts = optsOf(direction, "hard");
        const pool = matchPool(pack, opts);
        const draw = startMatchDraw(pack, pool);

        draw.workIn(pool.filter((_, i) => i % 4 === 0).map((w) => w.id));

        // Enough boards to go through the pool more than once.
        for (let i = 0; i < (2 * pool.length) / MATCH.pairsPerBoard; i++) {
          const board = clearBoard(draw);

          assert.equal(board.pairs.length, MATCH.pairsPerBoard);
          assertNoClash(pack, board);
        }

        const sample = sampleBoard(pack, pool);

        assert.equal(sample.pairs.length, MATCH.pairsPerBoard);
        assertNoClash(pack, sample);
      }
    });
  }

  const es = packs.find((p) => p.meta.id === "es-en") as LanguagePack;
  const word = (target: string) =>
    es.words.find((w) => w.target === target) as WordItem;
  const camino = word("el camino");
  const forma = word("la forma");
  /** `count` words that clash neither with each other nor with el camino or la forma. */
  const others = (count: number) =>
    es.words.reduce<WordItem[]>(
      (picked, w) =>
        picked.length < count &&
        ![camino, forma, ...picked].some((o) => sameAnswer(es, o, w))
          ? [...picked, w]
          : picked,
      [],
    );
  const has = (board: MatchBoard, w: WordItem) =>
    board.pairs.some((p) => p.itemId === w.id);

  it("el camino also means way, so the ready-screen board never holds it with la forma", () => {
    assert.ok(sameAnswer(es, camino, forma));
    const sample = sampleBoard(es, [camino, forma, ...others(6)]);

    assert.ok(has(sample, camino) && !has(sample, forma));
    assert.equal(sample.pairs.length, MATCH.pairsPerBoard);
  });

  it("a missed word skipped for a clash comes up on the next board", () => {
    for (let run = 0; run < 50; run++) {
      const draw = startMatchDraw(es, [camino, forma, ...others(22)]);

      // Both missed: the first two blocks of the draw each deal one of them.
      draw.workIn([camino.id, forma.id]);
      const [a, b] = [clearBoard(draw), clearBoard(draw)];

      assert.equal(a.pairs.length, MATCH.pairsPerBoard);
      assert.notEqual(has(a, camino), has(a, forma));
      assert.ok(has(b, has(a, camino) ? forma : camino));
    }
  });

  it("a small pool with a clash deals a smaller board, and the word left off leads the next", () => {
    const draw = startMatchDraw(es, [camino, forma, ...others(3)]);
    const a = clearBoard(draw);
    const b = draw.next().board as MatchBoard;

    assert.equal(a.pairs.length, 4);
    assert.equal(b.pairs[0].itemId, has(a, camino) ? forma.id : camino.id);
  });
});

describe("judging a pairing", () => {
  const pack = packs[0];
  const opts = optsOf("toBase");
  const round = startMatchDraw(pack, matchPool(pack, opts)).next();
  const [a, b] = round.board?.pairs ?? [];
  const judge = (wordItem: string, answer: string) => {
    const asked = pickRound(round, wordItem);

    return isAcceptedAnswer(
      answer,
      asked.accepted,
      pack.matching,
      asked.answerLang.code,
    );
  };

  it("a word with its own meaning is right", () =>
    assert.ok(judge(a.itemId, a.meaning.text)));
  it("a word with another pair's meaning is wrong", () =>
    assert.ok(!judge(a.itemId, b.meaning.text)));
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
    const draw = startMatchDraw(pack, matchPool(pack, opts));
    const first = draw.next();

    assert.ok(first.board, "the round has a board");
    assert.equal(first.board.locked.length, 0);
    draw.settle?.(first, "correct");
    const second = draw.next();

    assert.ok(second.board, "the round has a board");
    assert.deepEqual(second.board.locked, [first.itemId]);
    assert.notEqual(second.itemId, first.itemId);
    assert.deepEqual(second.board.tiles, first.board.tiles);
  });

  it("a wrong pair leaves the board as it was", () => {
    const draw = startMatchDraw(pack, matchPool(pack, opts));
    const first = draw.next();

    draw.settle?.(first, "wrong");
    const again = draw.next();

    assert.ok(first.board && again.board, "both rounds have a board");
    assert.equal(again.board.locked.length, 0);
    assert.equal(again.board.id, first.board.id);
  });

  it("a board whose fuse ran out is replaced, and each board has its own id", () => {
    const draw = startMatchDraw(pack, matchPool(pack, opts));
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
    const draw = startMatchDraw(pack, matchPool(pack, opts));
    const first = draw.next();
    let round = first;

    for (let i = 0; i < MATCH.pairsPerBoard; i++) {
      draw.settle?.(round, "correct");
      round = draw.next();
    }

    assert.ok(first.board && round.board, "both rounds have a board");
    assert.equal(round.board.locked.length, 0);
    const ids = new Set(first.board.pairs.map((p) => p.itemId));

    assert.ok(round.board.pairs.every((p) => !ids.has(p.itemId)));
  });

  it("a practice pool smaller than a board deals a smaller board", () => {
    const words = matchPool(pack, opts).slice(0, 3);
    const board = startMatchDraw(pack, words).next().board;

    assert.equal(board?.pairs.length, 3);
  });
});

describe("prompt kinds", () => {
  it("promptKindFor and wayOf agree", () => {
    for (const minigame of [
      "word-strike",
      "gap-guard",
      "matching-pairs",
    ] as const) {
      for (const direction of ["toTarget", "toBase"] as const) {
        const way = wayOf(promptKindFor(minigame, direction));

        assert.equal(way.minigame, minigame);

        if (minigame === "word-strike") {
          assert.equal(way.direction, direction);
        }
      }
    }
  });

  it("Matching pairs' kinds, older duels' matchToBase too, lead back to it with no direction", () => {
    assert.deepEqual(wayOf("matchToTarget"), {
      minigame: "matching-pairs",
      direction: null,
    });
    assert.deepEqual(wayOf("matchToBase"), {
      minigame: "matching-pairs",
      direction: null,
    });
  });
});

describe("isKindOf (the server's check of a duel's rounds)", () => {
  it("accepts a kind the minigame asks in the duel's direction", () => {
    assert.ok(isKindOf("word-strike", "toBase", "toBase"));
    assert.ok(isKindOf("gap-guard", null, "gap"));
  });

  it("accepts either Matching pairs kind in a duel with no direction", () => {
    assert.ok(isKindOf("matching-pairs", null, "matchToTarget"));
    assert.ok(isKindOf("matching-pairs", null, "matchToBase"));
  });

  it("rejects a missing direction for a minigame that has one, and a direction for one that has none", () => {
    assert.ok(!isKindOf("word-strike", null, "toTarget"));
    assert.ok(!isKindOf("matching-pairs", "toTarget", "matchToTarget"));
    assert.ok(!isKindOf("gap-guard", "toTarget", "gap"));
  });

  it("rejects another minigame's kind or direction", () => {
    assert.ok(!isKindOf("matching-pairs", "toBase", "toBase"));
    assert.ok(!isKindOf("word-strike", "toBase", "toTarget"));
  });
});

describe("recordedDirection (a duel's direction as the server keeps it)", () => {
  it("drops the direction a tab on an older bundle still sends with Matching pairs", () => {
    assert.equal(recordedDirection("matching-pairs", "toTarget"), null);
    assert.equal(recordedDirection("matching-pairs", "toBase"), null);
  });

  it("keeps every other minigame's direction as sent, for isKindOf to check", () => {
    assert.equal(recordedDirection("word-strike", "toBase"), "toBase");
    assert.equal(recordedDirection("word-strike", null), null);
    assert.equal(recordedDirection("gap-guard", "toTarget"), "toTarget");
  });
});

describe("a board's fuse", () => {
  it("is one fuse for the whole board, shorter each stage down to the floor", () => {
    assert.equal(
      boardFuseMs(fuseForStage("matching-pairs", 1), MATCH.pairsPerBoard),
      30_000,
    );
    assert.ok(
      boardFuseMs(fuseForStage("matching-pairs", 4), MATCH.pairsPerBoard) <
        boardFuseMs(fuseForStage("matching-pairs", 1), MATCH.pairsPerBoard),
    );
    assert.equal(
      boardFuseMs(fuseForStage("matching-pairs", 99), MATCH.pairsPerBoard),
      12_000,
    );
  });
});

describe("pairOf", () => {
  const pack = packs[0];
  const word = (target: string, reading?: string): WordItem => ({
    kind: "word",
    id: target,
    tier: 1,
    target,
    base: ["cat"],
    reading,
  });

  it("puts the word's reading on its target-language tile", () => {
    const pair = pairOf(pack, word("猫", "ねこ"));

    assert.equal(pair.meaning.text, "猫");
    assert.equal(pair.meaning.reading, "ねこ");
    assert.equal(pair.word.reading, undefined);
  });

  it("has no reading for a word written only in kana", () => {
    assert.equal(pairOf(pack, word("ねこ")).meaning.reading, undefined);
  });
});

describe("Matching pairs' rules", () => {
  const es = packs.find((p) => p.meta.id === "es-en");

  assert.ok(es);
  const opts = optsOf("toTarget", "easy");

  it("samples a board of the pack's first words, in order", () => {
    const sample = matchingPairsRules.sampleRound(es, opts);

    assert.equal(matchingPairsRules.id, "matching-pairs");
    assert.equal(sample.board?.id, "sample");
    assert.deepEqual(sample.board, sampleBoard(es, matchPool(es, opts)));
  });

  it("deals boards of the difficulty's words", () => {
    const board = matchingPairsRules.startDraw(es, opts).next().board;

    assert.equal(board?.pairs.length, MATCH.pairsPerBoard);
    assert.ok(board.pairs.every((p) => p.tier === 1));
  });

  it("asks the pair the player chose", () => {
    const round = matchingPairsRules.startDraw(es, opts).next();
    const chosen = round.board?.pairs.at(-1);

    assert.ok(chosen);
    assert.equal(
      matchingPairsRules.pickRound?.(round, chosen.itemId).itemId,
      chosen.itemId,
    );
  });
});
