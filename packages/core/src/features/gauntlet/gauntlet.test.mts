/**
 * Unit tests for Gauntlet's plain rules: the difficulty ladder, the hearts
 * per mode, the draw of each round's minigame, and the game missed most.
 *
 *   pnpm test
 */
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import type { RoundMinigameId } from "../../game/minigames/shared/ids.ts";
import type {
  Difficulty,
  MinigameOptions,
  PlayedRound,
  Reason,
  Round,
} from "../../game/types.ts";
import type { LanguagePack } from "../../packs/types.ts";
import {
  difficultyAt,
  gauntletHearts,
  ladderAt,
  missedMost,
  offersGauntlet,
  pickGame,
  roundsByGame,
  startGauntletDraw,
} from "./gauntlet.ts";

const lang = { lang: "xx", dir: "ltr" as const };
const pack = {} as LanguagePack;

function roundOf(itemId: string, board = false): Round {
  return {
    itemId,
    promptId: itemId,
    tier: 1,
    promptKind: "toTarget",
    prompt: { ...lang, text: itemId },
    accepted: [itemId],
    reveal: { ...lang, text: itemId },
    answerLang: { code: "xx", dir: "ltr", name: "Test", script: "latin" },
    ...(board ? { board: { id: "1", pairs: [], tiles: [], locked: [] } } : {}),
  };
}

/** A fake minigame whose draw logs what it was asked, and can't start at the difficulties given. */
function fakeGame(
  id: RoundMinigameId,
  log: string[] = [],
  emptyAt: readonly Difficulty[] = [],
) {
  return {
    id,
    usesDirection: false,
    startDraw: (_pack: LanguagePack, opts: MinigameOptions) => {
      if (emptyAt.includes(opts.difficulty)) {
        throw new Error("drawOrder needs a non-empty pool");
      }

      log.push(`start ${id} ${opts.difficulty} ${opts.direction}`);
      let n = 0;

      return {
        next: () => roundOf(`${id}-${String(++n)}`, id === "matching-pairs"),
        workIn: (ids: readonly string[]) => {
          log.push(`workIn ${id} ${ids.join(",")}`);
        },
        settle: (round: Round, reason: Reason) => {
          log.push(`settle ${id} ${round.itemId} ${reason}`);
        },
      };
    },
  };
}

describe("difficultyAt", () => {
  it("starts at Easy, Normal after 10 rounds and Difficult after 20", () => {
    assert.equal(difficultyAt(1), "easy");
    assert.equal(difficultyAt(10), "easy");
    assert.equal(difficultyAt(11), "normal");
    assert.equal(difficultyAt(20), "normal");
    assert.equal(difficultyAt(21), "hard");
    assert.equal(difficultyAt(80), "hard");
  });
});

describe("ladderAt", () => {
  it("fills each step of the ladder by the rounds finished", () => {
    assert.deepEqual(ladderAt(1, "playing").fill, [0, 0, 0]);
    assert.deepEqual(ladderAt(7, "resolving").fill, [0.7, 0, 0]);
    assert.deepEqual(ladderAt(11, "playing").fill, [1, 0, 0]);
    assert.deepEqual(ladderAt(15, "gameOver").fill, [1, 0.5, 0]);
    assert.deepEqual(ladderAt(20, "resolving").fill, [1, 1, 1]);
    assert.deepEqual(ladderAt(33, "playing").fill, [1, 1, 1]);
  });

  it("doesn't count the round being played until it resolves", () => {
    assert.deepEqual(ladderAt(8, "playing").fill, [0.7, 0, 0]);
    assert.deepEqual(ladderAt(8, "resolving").fill, [0.8, 0, 0]);
  });

  it("is empty before the first round", () => {
    assert.deepEqual(ladderAt(0, "idle"), { step: "easy", fill: [0, 0, 0] });
  });

  it("names the step the next round is played at", () => {
    assert.equal(ladderAt(10, "playing").step, "easy");
    assert.equal(ladderAt(10, "resolving").step, "normal");
    assert.equal(ladderAt(21, "playing").step, "hard");
  });
});

describe("offersGauntlet", () => {
  it("offers a run while two games it deals in rounds can deal", () => {
    assert.equal(offersGauntlet(["word-strike", "gap-guard"]), true);
    assert.equal(offersGauntlet(["word-strike"]), false);
    assert.equal(offersGauntlet([]), false);
  });

  it("never counts Typing race, which a run never deals", () => {
    assert.equal(offersGauntlet(["word-strike", "typing-race"]), false);
  });
});

describe("gauntletHearts", () => {
  it("gives NORMAL 3 hearts and ULTRA 1", () => {
    assert.equal(gauntletHearts("normal"), 3);
    assert.equal(gauntletHearts("ultra"), 1);
  });
});

describe("pickGame", () => {
  it("never picks the game just played", () => {
    const games: RoundMinigameId[] = ["word-strike", "gap-guard", "listening"];

    for (const r of [0, 0.4, 0.99]) {
      assert.notEqual(
        pickGame(games, "gap-guard", () => r),
        "gap-guard",
      );
    }
  });

  it("picks from every other game", () => {
    const games: RoundMinigameId[] = ["word-strike", "gap-guard", "listening"];
    const picked = new Set(
      [0, 0.6].map((r) => pickGame(games, "gap-guard", () => r)),
    );

    assert.deepEqual([...picked].sort(), ["listening", "word-strike"]);
  });

  it("repeats a lone game rather than having nothing to deal", () => {
    assert.equal(pickGame(["gap-guard"], "gap-guard"), "gap-guard");
  });
});

describe("startGauntletDraw", () => {
  it("never deals the same game twice in a row", () => {
    const draw = startGauntletDraw(pack, [
      fakeGame("word-strike"),
      fakeGame("gap-guard"),
      fakeGame("sentence-building"),
    ]);
    let last: RoundMinigameId | null = null;

    for (let n = 1; n <= 60; n++) {
      const { game } = draw.next(n);

      assert.notEqual(game, last);
      last = game;
    }
  });

  it("deals only the games it was given", () => {
    const draw = startGauntletDraw(pack, [
      fakeGame("word-strike"),
      fakeGame("listening"),
    ]);
    const dealt = new Set(
      Array.from({ length: 20 }, (_, i) => draw.next(i + 1).game),
    );

    assert.deepEqual([...dealt].sort(), ["listening", "word-strike"]);
  });

  it("starts each game's draw once per difficulty the ladder reaches, in the default direction", () => {
    const log: string[] = [];
    const draw = startGauntletDraw(
      pack,
      [fakeGame("word-strike", log), fakeGame("gap-guard", log)],
      () => 0,
    );

    for (let n = 1; n <= 12; n++) {
      draw.next(n);
    }

    assert.deepEqual(log, [
      "start word-strike easy toTarget",
      "start gap-guard easy toTarget",
      "start word-strike normal toTarget",
      "start gap-guard normal toTarget",
    ]);
  });

  it("deals the next round of a game's draw each time it comes back", () => {
    const draw = startGauntletDraw(
      pack,
      [fakeGame("word-strike"), fakeGame("gap-guard")],
      () => 0,
    );
    const items = [1, 2, 3, 4].map((n) => draw.next(n).round.itemId);

    assert.deepEqual(items, [
      "word-strike-1",
      "gap-guard-1",
      "word-strike-2",
      "gap-guard-2",
    ]);
  });

  it("skips a game that has nothing to ask at this difficulty", () => {
    const draw = startGauntletDraw(pack, [
      fakeGame("word-strike"),
      fakeGame("gap-guard", [], ["easy"]),
      fakeGame("listening"),
    ]);
    const dealt = Array.from({ length: 10 }, (_, i) => draw.next(i + 1).game);

    assert.ok(!dealt.includes("gap-guard"));
  });

  it("falls back to Difficult when no game can deal at the ladder's difficulty", () => {
    const log: string[] = [];
    const draw = startGauntletDraw(pack, [
      fakeGame("word-strike", log, ["easy"]),
    ]);

    assert.equal(draw.next(1).game, "word-strike");
    assert.deepEqual(log, ["start word-strike hard toTarget"]);
  });

  it("tells the round's own game how it resolved, and ends a board on a wrong pair", () => {
    const log: string[] = [];
    const draw = startGauntletDraw(
      pack,
      [fakeGame("matching-pairs", log), fakeGame("gap-guard", log)],
      () => 0,
    );
    const board = draw.next(1).round;

    draw.settle(board, "wrong");
    const gap = draw.next(2).round;

    draw.settle(gap, "correct");

    assert.deepEqual(log.slice(2), [
      "settle matching-pairs matching-pairs-1 timeout",
      "settle gap-guard gap-guard-1 correct",
    ]);
  });

  it("works each game's missed items into its draws, those started later too", () => {
    const log: string[] = [];
    const draw = startGauntletDraw(
      pack,
      [fakeGame("word-strike", log), fakeGame("gap-guard", log)],
      () => 0,
    );

    draw.next(1);
    draw.workIn((game) => (game === "word-strike" ? ["w1"] : ["g1"]));
    draw.next(11);

    assert.deepEqual(log, [
      "start word-strike easy toTarget",
      "start gap-guard easy toTarget",
      "workIn word-strike w1",
      "workIn gap-guard g1",
      "start word-strike normal toTarget",
      "workIn word-strike w1",
      "start gap-guard normal toTarget",
      "workIn gap-guard g1",
    ]);
  });
});

describe("missedMost", () => {
  const played = (game: RoundMinigameId, reason: Reason): PlayedRound => ({
    round: roundOf("x"),
    reason,
    answerMs: null,
    atMs: 0,
    stage: 1,
    game,
  });

  it("names the game with the most misses this run", () => {
    assert.equal(
      missedMost([
        played("gap-guard", "wrong"),
        played("listening", "timeout"),
        played("gap-guard", "timeout"),
        played("listening", "correct"),
      ]),
      "gap-guard",
    );
  });

  it("gives a tie to the game missed last", () => {
    assert.equal(
      missedMost([played("gap-guard", "wrong"), played("listening", "wrong")]),
      "listening",
    );
  });

  it("is null for a run with no misses", () => {
    assert.equal(missedMost([played("gap-guard", "correct")]), null);
  });
});

describe("roundsByGame", () => {
  const played = (game: RoundMinigameId, itemId: string): PlayedRound => ({
    round: roundOf(itemId),
    reason: "correct",
    answerMs: 1,
    atMs: 0,
    stage: 1,
    game,
  });

  it("groups a run's rounds by the game that dealt them, in order", () => {
    const groups = roundsByGame([
      played("gap-guard", "a"),
      played("word-strike", "b"),
      played("gap-guard", "c"),
    ]);

    assert.deepEqual(
      groups.map(({ game, rounds }) => [
        game,
        rounds.map((r) => r.round.itemId),
      ]),
      [
        ["gap-guard", ["a", "c"]],
        ["word-strike", ["b"]],
      ],
    );
  });
});
