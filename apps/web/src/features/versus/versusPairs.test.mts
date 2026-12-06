/**
 * Unit tests for a versus Matching pairs room (ADR 0012): the boards it deals,
 * the tiles both browsers see, and how the server judges a pair.
 *
 *   pnpm test
 */
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { describe, it } from "node:test";

import {
  MATCH,
  MAX_TIER,
  VERSUS,
  versusFuse,
} from "@fluency-arcade/core/config/game";
import { sameAnswer } from "@fluency-arcade/core/game/minigames/shared/sameAnswer";
import type { Round } from "@fluency-arcade/core/game/types";
import { askableWords, loadPack } from "@fluency-arcade/core/packs/index";

import {
  boardWinner,
  claimedKeys,
  claimPair,
  judgePair,
  lockoutEndMs,
  lockoutUntil,
  pairGiven,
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
  raceText: "words",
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

describe("claimedKeys: the tiles of a seat's claimed pairs", () => {
  const round = boardRound(5);
  const pairs = round.board?.pairs ?? [];

  it("gives the word tile's key, then its meaning's, for each claimed word", () => {
    const k = keysOf(round, 5, pairs[1].itemId);

    assert.deepEqual(claimedKeys(rankFor(5), [pairs[1].itemId]), [
      k.word,
      k.meaning,
    ]);
    assert.deepEqual(claimedKeys(rankFor(5), []), []);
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

describe("claimPair: both players race on one board", () => {
  const none = { p1: [], p2: [] };

  it("claims a free pair for the seat that sent it, and the board goes on", () => {
    assert.deepEqual(claimPair(none, "p2", "a"), {
      claims: { p1: [], p2: ["a"] },
      ended: false,
      winner: null,
    });
  });

  it("refuses a pair already claimed: only the first claim on a tile counts", () => {
    const first = claimPair(none, "p1", "a");

    assert.ok(first);
    assert.equal(claimPair(first.claims, "p2", "a"), null);
    assert.equal(claimPair(first.claims, "p1", "a"), null);
  });

  it("ends the board as soon as a seat has 4 of the 6 pairs, and that seat wins it", () => {
    assert.equal(MATCH.pairsToWin, 4);
    assert.deepEqual(
      claimPair({ p1: ["a", "b", "c"], p2: ["d", "e"] }, "p1", "f"),
      {
        claims: { p1: ["a", "b", "c", "f"], p2: ["d", "e"] },
        ended: true,
        winner: "p1",
      },
    );
    assert.equal(
      claimPair({ p1: ["a"], p2: ["b", "c"] }, "p2", "d")?.ended,
      false,
    );
  });

  it("ends once every pair on a smaller board is claimed, more pairs taking it", () => {
    assert.deepEqual(
      claimPair({ p1: ["a", "b"], p2: ["c", "d"] }, "p1", "e", 5),
      {
        claims: { p1: ["a", "b", "e"], p2: ["c", "d"] },
        ended: true,
        winner: "p1",
      },
    );
    assert.equal(
      claimPair({ p1: ["a", "b"], p2: ["c"] }, "p2", "d", 5)?.ended,
      false,
    );
  });

  it("ends in a draw when all 6 are claimed at 3 each", () => {
    assert.deepEqual(
      claimPair({ p1: ["a", "b", "c"], p2: ["d", "e"] }, "p2", "f"),
      {
        claims: { p1: ["a", "b", "c"], p2: ["d", "e", "f"] },
        ended: true,
        winner: null,
      },
    );
  });
});

describe("boardWinner: who takes a board when its fuse runs out", () => {
  it("is the seat with more pairs", () => {
    assert.equal(boardWinner({ p1: ["a", "b"], p2: ["c"] }), "p1");
    assert.equal(boardWinner({ p1: [], p2: ["c"] }), "p2");
  });

  it("is nobody at equal pairs: a draw, no heart breaks", () => {
    assert.equal(boardWinner({ p1: ["a", "b"], p2: ["c", "d"] }), null);
    assert.equal(boardWinner({ p1: [], p2: [] }), null);
  });
});

describe("a wrong pair's lockout", () => {
  const now = new Date("2026-12-03T10:00:00.000Z");

  it("lasts 2 seconds from the wrong pair", () => {
    assert.equal(VERSUS.pairLockoutMs, 2_000);
    assert.equal(lockoutUntil(now), "2026-12-03T10:00:02.000Z");
  });

  it("tells the browser when it ends, by the server's clock", () => {
    assert.equal(lockoutEndMs(lockoutUntil(now)), now.getTime() + 2_000);
    assert.equal(lockoutEndMs(null), null);
  });
});
