/**
 * Unit tests for a versus Matching pairs room (ADR 0012): the boards it deals,
 * the tiles both browsers see, and how the server judges a pair.
 *
 *   pnpm test
 */
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { describe, it } from "node:test";

import { MATCH, MAX_TIER, VERSUS, versusFuse } from "../config/game.ts";
import { askableWords, loadPack } from "../packs/index.ts";
import { sameAnswer } from "./minigames/sameAnswer.ts";
import type { Round } from "./types.ts";
import {
  boardAnswer,
  judgePair,
  lockedKeys,
  pairGiven,
  revealedPairs,
  seatRound,
} from "./versusPairs.ts";
import {
  canDeal,
  dealDraw,
  roomRound,
  type RoomSettings,
  roundFuseMs,
} from "./versusRounds.ts";

const pack = await loadPack("ko-en");
const words = askableWords(pack);
const wordOf = new Map(words.map((w) => [w.id, w]));

const pairsRoom: RoomSettings = {
  minigame: "matching-pairs",
  direction: "toTarget",
  difficulty: "hard",
};

describe("dealDraw for a Matching pairs room", () => {
  it("deals one board per round: a full board of askable words within the difficulty", () => {
    for (const difficulty of ["easy", "normal", "hard"] as const) {
      const draw = dealDraw(pack, { ...pairsRoom, difficulty });

      assert.equal(draw.length, VERSUS.maxRounds);

      for (const board of draw) {
        const ids = board.split(",");

        assert.equal(ids.length, MATCH.pairsPerBoard);
        assert.equal(new Set(ids).size, ids.length, `${board}: no repeats`);

        for (const id of ids) {
          const word = wordOf.get(id);

          assert.ok(word, `${id} is an askable word`);
          assert.ok(
            word.tier <= MAX_TIER[difficulty],
            `${id} in ${difficulty}`,
          );
        }
      }
    }
  });

  it("never puts two words with the same answer on one board", () => {
    for (const board of dealDraw(pack, pairsRoom)) {
      const onBoard = board.split(",").flatMap((id) => wordOf.get(id) ?? []);

      for (const [i, a] of onBoard.entries()) {
        for (const b of onBoard.slice(i + 1)) {
          assert.equal(sameAnswer(pack, a, b), false, `${a.id} and ${b.id}`);
        }
      }
    }
  });
});

describe("canDeal for a Matching pairs room", () => {
  it("can deal with enough words for a board, and not with fewer", () => {
    const keep = new Set(
      words.slice(0, MATCH.pairsPerBoard - 1).map((w) => w.id),
    );
    const few = {
      ...pack,
      words: pack.words.map((w) =>
        keep.has(w.id) ? w : { ...w, retired: true },
      ),
    };

    assert.equal(canDeal(pack, pairsRoom), true);
    assert.equal(canDeal(few, pairsRoom), false);
    assert.equal(canDeal(few, { ...pairsRoom, minigame: "word-strike" }), true);
  });
});

/** A rank per round, as the server makes one: a hash of the room id, match, round and option. */
const rankFor =
  (round: number) =>
  (option: string): string =>
    createHash("sha256")
      .update(`room:1:${String(round)}:${option}`)
      .digest("hex");

const boardRound = (n: number, promptId = dealDraw(pack, pairsRoom)[0]) =>
  roomRound(pack, pairsRoom, promptId, rankFor(n));

/** The keys of a board's word tile and meaning tile for one of its words, as the browser sees them. */
function keysOf(round: Round, n: number, itemId: string) {
  const seen = seatRound(round, rankFor(n)).tiles ?? [];
  const pair = round.board?.pairs.find((p) => p.itemId === itemId);
  const key = (side: "word" | "meaning", text?: string) =>
    seen.find((t) => t.side === side && t.text.text === text)?.key ?? "";

  return {
    word: key("word", pair?.word.text),
    meaning: key("meaning", pair?.meaning.text),
  };
}

describe("the board both players see", () => {
  const promptId = dealDraw(pack, pairsRoom)[0];

  it("is the same board, tiles in the same places, for the same room, match and round", () => {
    for (let n = 1; n <= 10; n++) {
      assert.deepEqual(
        seatRound(boardRound(n, promptId), rankFor(n)),
        seatRound(boardRound(n, promptId), rankFor(n)),
      );
    }
  });

  it("puts the tiles in other places in another round", () => {
    const orders = new Set(
      Array.from({ length: 10 }, (_, n) =>
        (seatRound(boardRound(n, promptId), rankFor(n)).tiles ?? [])
          .map((t) => t.text.text)
          .join("|"),
      ),
    );

    assert.ok(orders.size > 1);
  });

  it("shows every word and meaning of the board once, as 12 tiles", () => {
    const round = boardRound(1, promptId);
    const tiles = seatRound(round, rankFor(1)).tiles ?? [];
    const texts = (round.board?.pairs ?? []).flatMap((p) => [
      `word:${p.word.text}`,
      `meaning:${p.meaning.text}`,
    ]);

    assert.equal(tiles.length, 2 * MATCH.pairsPerBoard);
    assert.deepEqual(
      tiles.map((t) => `${t.side}:${t.text.text}`).sort(),
      texts.sort(),
    );
    assert.equal(new Set(tiles.map((t) => t.key)).size, tiles.length);
  });

  it("carries no item id: not on its tiles, the round or the prompt id", () => {
    const round = boardRound(1, promptId);
    const seen = JSON.stringify(seatRound(round, rankFor(1)));

    assert.equal("board" in seatRound(round, rankFor(1)), false);

    for (const id of promptId.split(",")) {
      assert.equal(seen.includes(`"${id}"`), false, `${id} not sent`);
      assert.equal(seen.includes(id), false, `${id} not in any key`);
    }
  });

  it("leaves a round with no board as it is", () => {
    const word = roomRound(
      pack,
      { ...pairsRoom, minigame: "word-strike" },
      words[0].id,
      rankFor(1),
    );

    assert.deepEqual(seatRound(word, rankFor(1)), word);
  });
});

describe("judgePair: the server judges a pair from its two tile keys", () => {
  const round = boardRound(3);
  const pairs = round.board?.pairs ?? [];
  const [first, second] = pairs;

  it("finds the word a right pair locks in, either tile first", () => {
    const k = keysOf(round, 3, first.itemId);

    assert.equal(
      judgePair(round, rankFor(3), pairGiven(k.word, k.meaning)),
      first.itemId,
    );
    assert.equal(
      judgePair(round, rankFor(3), pairGiven(k.meaning, k.word)),
      first.itemId,
    );
  });

  it("judges a word with another word's meaning wrong", () => {
    const a = keysOf(round, 3, first.itemId);
    const b = keysOf(round, 3, second.itemId);

    assert.equal(
      judgePair(round, rankFor(3), pairGiven(a.word, b.meaning)),
      null,
    );
  });

  it("judges two tiles of one side, one tile twice, or keys not on the board wrong", () => {
    const a = keysOf(round, 3, first.itemId);
    const b = keysOf(round, 3, second.itemId);

    assert.equal(judgePair(round, rankFor(3), pairGiven(a.word, b.word)), null);
    assert.equal(judgePair(round, rankFor(3), pairGiven(a.word, a.word)), null);
    assert.equal(judgePair(round, rankFor(3), pairGiven("x", "y")), null);
    assert.equal(judgePair(round, rankFor(3), "garbage"), null);
  });

  it("judges a pair by another round's keys wrong", () => {
    const other = keysOf(boardRound(4, round.promptId), 4, first.itemId);

    assert.equal(
      judgePair(round, rankFor(3), pairGiven(other.word, other.meaning)),
      null,
    );
  });
});

describe("a seat's locked pairs and the board's result", () => {
  const round = boardRound(5);
  const pairs = round.board?.pairs ?? [];

  it("gives a seat the keys of the tiles of its own locked pairs only", () => {
    const k = keysOf(round, 5, pairs[1].itemId);

    assert.deepEqual(
      lockedKeys(rankFor(5), [pairs[1].itemId]).sort(),
      [k.word, k.meaning].sort(),
    );
    assert.deepEqual(lockedKeys(rankFor(5), []), []);
  });

  it("shows every pair with the result: the word tile's key, then its meaning's", () => {
    assert.deepEqual(
      revealedPairs(round, rankFor(5)),
      pairs.map((p) => {
        const k = keysOf(round, 5, p.itemId);

        return [k.word, k.meaning];
      }),
    );
  });
});

describe("roundFuseMs: a board's one fuse", () => {
  it("is 30 s at the start, 3 s shorter for each heart broken, down to 12 s", () => {
    assert.equal(roundFuseMs("matching-pairs", 0), 30_000);
    assert.equal(roundFuseMs("matching-pairs", 1), 27_000);
    assert.equal(roundFuseMs("matching-pairs", 6), 12_000);
    assert.equal(roundFuseMs("matching-pairs", 20), 12_000);
  });

  it("leaves the other games on the versus fuse", () => {
    assert.equal(roundFuseMs("word-strike", 1), versusFuse(1));
  });
});

describe("boardAnswer: what the server does with an answer on a board", () => {
  const round = boardRound(6);
  const [first, second] = round.board?.pairs ?? [];

  it("locks a right pair in, the board cleared once all its pairs are", () => {
    const k = keysOf(round, 6, first.itemId);

    assert.deepEqual(
      boardAnswer(round, rankFor(6), pairGiven(k.word, k.meaning)),
      {
        kind: "lock",
        itemId: first.itemId,
        clearAt: MATCH.pairsPerBoard,
      },
    );
  });

  it("puts the seat out of the round for a wrong pair", () => {
    const a = keysOf(round, 6, first.itemId);
    const b = keysOf(round, 6, second.itemId);

    assert.deepEqual(
      boardAnswer(round, rankFor(6), pairGiven(a.word, b.meaning)),
      {
        kind: "out",
      },
    );
  });

  it("leaves a round with no board to the usual judging", () => {
    const word = roomRound(
      pack,
      { ...pairsRoom, minigame: "word-strike" },
      words[0].id,
      rankFor(6),
    );

    assert.equal(boardAnswer(word, rankFor(6), "anything"), null);
  });
});
