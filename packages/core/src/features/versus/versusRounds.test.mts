/**
 * Unit tests for what a versus room deals and how it judges answers (ADR 0012),
 * run against the real packs.
 *
 *   pnpm test
 */
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { LISTENING, MAX_TIER, RULES, VERSUS } from "../../config/game.ts";
import {
  buildSentenceRound,
  builtSentence,
  sentencePool,
} from "../../game/minigames/sentence-building/sentenceBuildingRounds.ts";
import type { VersusMinigameId } from "../../game/minigames/shared/ids.ts";
import { sameAnswer } from "../../game/minigames/shared/sameAnswer.ts";
import { normalizeAnswer } from "../../lib/matching.ts";
import {
  askableGaps,
  askableWords,
  itemTier,
  listPacks,
  loadPack,
} from "../../packs/index.ts";
import type { GapPrompt, LanguagePack } from "../../packs/types.ts";
import {
  canDeal,
  canDealRandom,
  dealDraw,
  dealtSettings,
  drawGame,
  isRightAnswer,
  isSameChoice,
  roomRound,
  type RoomSettings,
  roundDeadline,
  settingsChange,
  settleChoice,
  shownTicks,
} from "./versusRounds.ts";

const packs = new Map(
  await Promise.all(
    listPacks().map(async (m) => [m.id, await loadPack(m.id)] as const),
  ),
);
const getPack = (id: string): LanguagePack => {
  const pack = packs.get(id);

  if (!pack) {
    throw new Error(`Unknown pack: ${id}`);
  }

  return pack;
};
/** Packs with gap sentences: Gap Guard isn't offered for one without (`Minigame.hasContent`). */
const gapPacks = listPacks().filter((m) => getPack(m.id).gaps.length > 0);

const gapRoom: RoomSettings = {
  minigame: "gap-guard",
  direction: "toTarget",
  difficulty: "easy",
  raceText: "words",
};
const wordRoom: RoomSettings = {
  minigame: "word-strike",
  direction: "toTarget",
  difficulty: "easy",
  raceText: "words",
};
const choiceRoom: RoomSettings = {
  minigame: "multiple-choice",
  direction: "toTarget",
  difficulty: "easy",
  raceText: "words",
};
const listeningRoom: RoomSettings = {
  minigame: "listening",
  direction: "toTarget",
  difficulty: "easy",
  raceText: "words",
};
const sentenceRoom: RoomSettings = {
  minigame: "sentence-building",
  direction: "toTarget",
  difficulty: "easy",
  raceText: "words",
};
const byOption = (option: string) => option;
const reversed = (option: string) => Array.from(option).reverse().join("");

/** A copy of the pack with every gap sentence retired. */
const withoutGaps = (pack: LanguagePack): LanguagePack => ({
  ...pack,
  gaps: pack.gaps.map((g) => ({ ...g, retired: true })),
});

describe("dealDraw for a Gap Guard room", () => {
  for (const meta of gapPacks) {
    const pack = getPack(meta.id);

    it(`${meta.id}: deals askable gap sentences within the difficulty, one per round`, () => {
      const askable = new Map(askableGaps(pack).map((g) => [g.id, g]));

      for (const difficulty of ["easy", "normal", "hard"] as const) {
        const draw = dealDraw(pack, { ...gapRoom, difficulty });

        assert.equal(draw.length, VERSUS.maxRounds);

        for (const id of draw) {
          const gap = askable.get(id);

          assert.ok(gap, `${id} is an askable gap`);
          assert.ok(
            itemTier(pack, gap.tests) <= MAX_TIER[difficulty],
            `${id} is within ${difficulty}`,
          );
        }
      }
    });
  }

  it("never repeats a gap sentence within a draw", () => {
    const pack = getPack("ko-en");
    const draw = dealDraw(pack, gapRoom);

    assert.equal(new Set(draw).size, draw.length);
  });

  it("deals the whole pool before repeating a gap sentence", () => {
    const full = getPack("ko-en");
    const pool = askableGaps(full).filter(
      (g) => itemTier(full, g.tests) <= MAX_TIER.easy,
    );
    const keep = new Set(pool.slice(0, 30).map((g) => g.id));
    const pack = {
      ...full,
      gaps: full.gaps.map((g) =>
        keep.has(g.id) ? g : { ...g, retired: true },
      ),
    };
    const draw = dealDraw(pack, gapRoom);

    assert.equal(new Set(draw.slice(0, keep.size)).size, keep.size);
  });

  it("Word Strike rooms still deal words", () => {
    const pack = getPack("ko-en");
    const words = new Set(askableWords(pack).map((w) => w.id));

    assert.ok(dealDraw(pack, wordRoom).every((id) => words.has(id)));
  });
});

describe("canDeal", () => {
  it("is true for a pack with gap sentences at the difficulty", () => {
    assert.equal(canDeal(getPack("ko-en"), gapRoom), true);
  });

  it("is false for Gap Guard when every gap sentence is retired, and Word Strike is unaffected", () => {
    const pack = withoutGaps(getPack("ko-en"));

    assert.equal(canDeal(pack, gapRoom), false);
    assert.equal(canDeal(pack, wordRoom), true);
  });
});

describe("roomRound for a Gap Guard room", () => {
  const pack = getPack("ko-en");
  const gap = askableGaps(pack)[0];

  it("shows the gap sentence's options in the order the rank fixes", () => {
    const round = roomRound(pack, gapRoom, gap.id, byOption);

    assert.deepEqual(round.options, gap.options.slice().sort());
    assert.deepEqual(
      roomRound(pack, gapRoom, gap.id, byOption).options,
      round.options,
      "same rank, same order",
    );
    assert.deepEqual(
      new Set(roomRound(pack, gapRoom, gap.id, reversed).options),
      new Set(gap.options),
      "another rank keeps the same options",
    );
  });

  it("asks the gap's tested item, as a gap prompt", () => {
    const round = roomRound(pack, gapRoom, gap.id, byOption);

    assert.equal(round.promptId, gap.id);
    assert.equal(round.itemId, gap.tests);
    assert.equal(round.promptKind, "gap");
  });

  it("still resolves a retired gap sentence", () => {
    assert.equal(
      roomRound(withoutGaps(pack), gapRoom, gap.id, byOption).promptId,
      gap.id,
    );
  });

  it("throws on an id that isn't a gap sentence", () => {
    assert.throws(() => roomRound(pack, gapRoom, "no-such-gap", byOption));
  });
});

describe("isRightAnswer on a Gap Guard pick", () => {
  for (const meta of gapPacks) {
    const pack = getPack(meta.id);

    it(`${meta.id}: only the gap's answer is right`, () => {
      for (const gap of askableGaps(pack).slice(0, 20)) {
        const round = roomRound(pack, gapRoom, gap.id, byOption);

        for (const option of round.options ?? []) {
          assert.equal(
            isRightAnswer(pack, round, option),
            option === gap.answer,
            `${gap.id}: ${option}`,
          );
        }
      }
    });
  }
});

describe("dealtSettings: a round keeps the game and direction it was dealt with", () => {
  const pack = getPack("es-en");
  const wordId = askableWords(pack)[0].id;
  const flipped: RoomSettings = { ...gapRoom, direction: "toBase" };

  it("keeps the round's own game and direction after PLAYER 1 changes the room's", () => {
    const settings = dealtSettings(flipped, {
      minigame: "word-strike",
      direction: "toTarget",
    });

    assert.deepEqual(settings, wordRoom);
    assert.deepEqual(
      roomRound(pack, settings, wordId, byOption),
      roomRound(pack, wordRoom, wordId, byOption),
    );
  });

  it("takes the room's settings for a round dealt before rounds kept their own", () => {
    assert.deepEqual(
      dealtSettings(flipped, { minigame: null, direction: null }),
      flipped,
    );
  });

  it("keeps the room's difficulty, which only the draw uses", () => {
    const hard: RoomSettings = { ...flipped, difficulty: "hard" };

    assert.equal(
      dealtSettings(hard, { minigame: "word-strike", direction: "toTarget" })
        .difficulty,
      "hard",
    );
  });
});

describe("settingsChange: what PLAYER 1's change writes to the room", () => {
  const pack = getPack("ko-en");
  const hardGaps = { ...gapRoom, difficulty: "hard" } as const;

  it("takes the new settings", () => {
    const change = settingsChange(pack, { ...hardGaps, randomGames: null });

    assert.equal(change.minigame, "gap-guard");
    assert.equal(change.difficulty, "hard");
    assert.equal(change.direction, "toTarget");
  });

  it("deals the draw again for the new game and difficulty", () => {
    const askable = new Set(askableGaps(pack).map((g) => g.id));
    const { draw } = settingsChange(pack, { ...hardGaps, randomGames: null });

    assert.equal(draw.length, VERSUS.maxRounds);
    assert.ok(
      draw.every((id) => askable.has(id)),
      "every prompt is a gap sentence",
    );
  });

  it("cancels both REMATCH presses", () => {
    const change = settingsChange(pack, { ...wordRoom, randomGames: null });

    assert.equal(change.p1Rematch, false);
    assert.equal(change.p2Rematch, false);
  });
});

describe("a Multiple choice room", () => {
  const pack = getPack("ko-en");
  const words = askableWords(pack);
  const word = words[0];
  /** A rank per round, as the server makes one from the room id, match and round. */
  const rankFor =
    (round: number) =>
    (key: string): string =>
      `${String(round)}:${key}`;

  it("deals askable words within the difficulty, one per round", () => {
    const askable = new Map(words.map((w) => [w.id, w]));

    for (const difficulty of ["easy", "normal", "hard"] as const) {
      const draw = dealDraw(pack, { ...choiceRoom, difficulty });

      assert.equal(draw.length, VERSUS.maxRounds);

      for (const id of draw) {
        const dealt = askable.get(id);

        assert.ok(dealt, `${id} is an askable word`);
        assert.ok(dealt.tier <= MAX_TIER[difficulty], `${id} in ${difficulty}`);
      }
    }
  });

  it("can deal with enough words for four options, and not with fewer", () => {
    const keep = new Set(
      words.slice(0, RULES.choiceOptions - 1).map((w) => w.id),
    );
    const few = {
      ...pack,
      words: pack.words.map((w) =>
        keep.has(w.id) ? w : { ...w, retired: true },
      ),
    };

    assert.equal(canDeal(pack, choiceRoom), true);
    assert.equal(canDeal(few, choiceRoom), false);
    assert.equal(canDeal(few, wordRoom), true);
  });

  it("gives both players the same round for the same room, match and round", () => {
    for (let n = 0; n < 20; n++) {
      assert.deepEqual(
        roomRound(pack, choiceRoom, word.id, rankFor(n)),
        roomRound(pack, choiceRoom, word.id, rankFor(n)),
      );
    }
  });

  it("asks both ways round and orders the options differently across rounds", () => {
    const rounds = Array.from({ length: 40 }, (_, n) =>
      roomRound(pack, choiceRoom, word.id, rankFor(n)),
    );

    assert.deepEqual(
      new Set(rounds.map((r) => r.promptKind)),
      new Set(["toTarget", "toBase"]),
    );
    assert.ok(
      new Set(rounds.map((r) => r.options?.indexOf(r.reveal.text))).size > 1,
      "the right option moves",
    );
  });

  it("ignores the room's stored direction", () => {
    assert.deepEqual(
      roomRound(
        pack,
        { ...choiceRoom, direction: "toBase" },
        word.id,
        rankFor(1),
      ),
      roomRound(pack, choiceRoom, word.id, rankFor(1)),
    );
  });

  for (const meta of listPacks()) {
    const each = getPack(meta.id);

    it(`${meta.id}: four options, one right, never two with the same meaning`, () => {
      // Every word shown by that text: homographs ("el cuarto") look the same.
      const byText = (round: ReturnType<typeof roomRound>, text: string) =>
        askableWords(each).filter((w) =>
          round.promptKind === "toTarget"
            ? w.target === text
            : w.base[0] === text,
        );

      for (const [n, w] of askableWords(each).slice(0, 60).entries()) {
        const round = roomRound(each, choiceRoom, w.id, rankFor(n));
        const options = round.options ?? [];
        const lang = round.answerLang.code;

        assert.equal(round.itemId, w.id);
        assert.equal(options.length, RULES.choiceOptions);
        assert.equal(
          new Set(options.map((o) => normalizeAnswer(o, each.matching, lang)))
            .size,
          options.length,
        );
        assert.deepEqual(
          options.filter((o) => isRightAnswer(each, round, o)),
          [round.reveal.text],
        );

        const optionWords = options.map((o) =>
          o === round.reveal.text ? [w] : byText(round, o),
        );

        for (const [i, a] of optionWords.entries()) {
          for (const b of optionWords.slice(i + 1)) {
            assert.ok(
              a.some((x) => b.some((y) => !sameAnswer(each, x, y))),
              `${w.id}: same meaning`,
            );
          }
        }
      }
    });
  }

  it("still resolves a retired word, and throws on an unknown one", () => {
    const retired = {
      ...pack,
      words: pack.words.map((w) => ({ ...w, retired: true })),
    };

    assert.equal(
      roomRound(retired, choiceRoom, word.id, rankFor(1)).itemId,
      word.id,
    );
    assert.throws(() =>
      roomRound(pack, choiceRoom, "no-such-word", rankFor(1)),
    );
  });
});

describe("a Listening room", () => {
  const pack = getPack("ko-en");
  const words = askableWords(pack);
  /** A rank per round, as the server makes one from the room id, match and round. */
  const rankFor =
    (round: number) =>
    (key: string): string =>
      `${String(round)}:${key}`;

  it("can deal with enough words for four meanings, and not with fewer", () => {
    const keep = new Set(
      words.slice(0, RULES.choiceOptions - 1).map((w) => w.id),
    );
    const few = {
      ...pack,
      words: pack.words.map((w) =>
        keep.has(w.id) ? w : { ...w, retired: true },
      ),
    };

    assert.equal(canDeal(pack, listeningRoom), true);
    assert.equal(canDeal(few, listeningRoom), false);
  });

  it("deals askable words within the difficulty, one per round", () => {
    const askable = new Map(words.map((w) => [w.id, w]));

    for (const difficulty of ["easy", "normal", "hard"] as const) {
      const draw = dealDraw(pack, { ...listeningRoom, difficulty });

      assert.equal(draw.length, VERSUS.maxRounds);

      for (const id of draw) {
        const dealt = askable.get(id);

        assert.ok(dealt, `${id} is an askable word`);
        assert.ok(dealt.tier <= MAX_TIER[difficulty], `${id} in ${difficulty}`);
      }
    }
  });

  it("says the target word and asks its meaning from four options, one right", () => {
    for (const [n, w] of words.slice(0, 40).entries()) {
      const round = roomRound(pack, listeningRoom, w.id, rankFor(n));
      const options = round.options ?? [];

      assert.equal(round.spoken, true);
      assert.equal(round.promptKind, "toBase");
      assert.equal(round.prompt.text, w.target);
      assert.equal(options.length, RULES.choiceOptions);
      assert.deepEqual(
        options.filter((o) => isRightAnswer(pack, round, o)),
        [w.base[0]],
      );
    }
  });

  it("gives both players the same options in the same order for the same room, match and round", () => {
    const word = words[0];

    for (let n = 0; n < 20; n++) {
      assert.deepEqual(
        roomRound(pack, listeningRoom, word.id, rankFor(n)),
        roomRound(pack, listeningRoom, word.id, rankFor(n)),
      );
    }
  });

  it("orders the options differently across rounds", () => {
    const rounds = Array.from({ length: 40 }, (_, n) =>
      roomRound(pack, listeningRoom, words[0].id, rankFor(n)),
    );

    assert.ok(
      new Set(rounds.map((r) => r.options?.indexOf(r.reveal.text))).size > 1,
      "the right option moves",
    );
  });

  it("ignores the room's stored direction", () => {
    assert.deepEqual(
      roomRound(
        pack,
        { ...listeningRoom, direction: "toBase" },
        words[0].id,
        rankFor(1),
      ),
      roomRound(pack, listeningRoom, words[0].id, rankFor(1)),
    );
  });

  it("judges a wrong meaning wrong", () => {
    const round = roomRound(pack, listeningRoom, words[0].id, rankFor(1));
    const wrong = (round.options ?? []).filter((o) => o !== round.reveal.text);

    assert.equal(wrong.length, RULES.choiceOptions - 1);

    for (const o of wrong) {
      assert.equal(isRightAnswer(pack, round, o), false);
    }
  });
});

describe("a Sentence building room", () => {
  const pack = getPack("es-en");

  it("can deal with buildable sentences in the difficulty, and not without", () => {
    assert.equal(canDeal(pack, sentenceRoom), true);
    assert.equal(canDeal(withoutGaps(pack), sentenceRoom), false);
  });

  it("deals buildable gap sentences within the difficulty, one per round", () => {
    for (const difficulty of ["easy", "normal", "hard"] as const) {
      const pool = new Set(sentencePool(pack, difficulty).map((g) => g.id));
      const draw = dealDraw(pack, { ...sentenceRoom, difficulty });

      assert.equal(draw.length, VERSUS.maxRounds);

      for (const id of draw) {
        assert.ok(pool.has(id), `${id} is buildable in ${difficulty}`);
      }
    }
  });
});

describe("roomRound for a Sentence building room", () => {
  const pack = getPack("es-en");
  const gaps = sentencePool(pack, "hard");
  const gap = gaps[0];
  /** The gap's tiles in sentence order, as solo's preview deals them. */
  const inOrder = (g: GapPrompt) =>
    buildSentenceRound(pack, g, false).options ?? [];

  it("asks the line in the base language and deals the sentence's tiles", () => {
    const round = roomRound(pack, sentenceRoom, gap.id, byOption);

    assert.equal(round.promptId, gap.id);
    assert.equal(round.itemId, gap.tests);
    assert.equal(round.promptKind, "gap");
    assert.equal(round.prompt.text, gap.translation);
    assert.deepEqual(
      round.options?.slice().sort(),
      inOrder(gap).slice().sort(),
    );
  });

  it("sorts the tiles by the round's rank, the same for the same room, match and round", () => {
    const round = roomRound(pack, sentenceRoom, gap.id, reversed);
    const sorted = inOrder(gap)
      .slice()
      .sort((a, b) => (reversed(a) < reversed(b) ? -1 : 1));

    assert.notDeepEqual(
      sorted,
      inOrder(gap),
      "this rank doesn't sort the gap into order",
    );
    assert.deepEqual(round.options, sorted);

    assert.deepEqual(
      roomRound(pack, sentenceRoom, gap.id, reversed),
      round,
      "same rank, same round",
    );
  });

  it("moves the tiles one place round when the rank sorts them into the sentence's order", () => {
    const tiles = inOrder(gap);
    const keepOrder = (word: string) =>
      String(tiles.indexOf(word)).padStart(2, "0");

    assert.deepEqual(roomRound(pack, sentenceRoom, gap.id, keepOrder).options, [
      ...tiles.slice(1),
      tiles[0],
    ]);
  });

  it("never deals the tiles in the sentence's order unless every order is", () => {
    for (const g of gaps) {
      const tiles = inOrder(g);

      for (const rank of [byOption, reversed]) {
        const options = roomRound(pack, sentenceRoom, g.id, rank).options;

        if (new Set(tiles).size > 1) {
          assert.notDeepEqual(options, tiles, g.id);
        }
      }
    }
  });

  it("still resolves a retired gap sentence", () => {
    assert.equal(
      roomRound(withoutGaps(pack), sentenceRoom, gap.id, byOption).promptId,
      gap.id,
    );
  });
});

describe("isRightAnswer on a built sentence", () => {
  const pack = getPack("es-en");
  const round = roomRound(pack, sentenceRoom, "gap.cat-in-garden", byOption);
  const tiles = round.options ?? [];
  /** Builds the words in this order from the round's tiles, the first "el" tile placed first when `elFirst`, else the second. */
  const build = (words: string[], elFirst: boolean) => {
    const els = tiles.flatMap((t, i) => (t === "el" ? [i] : []));
    const order = elFirst ? els : els.slice().reverse();
    let el = 0;

    return builtSentence(
      round,
      words.map((w) => (w === "el" ? order[el++] : tiles.indexOf(w))),
    );
  };
  const sentence = ["el", "gato", "está", "en", "el", "jardín"];

  it("judges the sentence right whichever of the identical words goes where", () => {
    assert.equal(isRightAnswer(pack, round, build(sentence, true)), true);
    assert.equal(isRightAnswer(pack, round, build(sentence, false)), true);
  });

  it("builds the sentence from the round as the browser sees it before the result, opening and final punctuation included", () => {
    const question = roomRound(pack, sentenceRoom, "gap.where-key", byOption);
    // The server holds these back until the round is decided (`snapshotOf`).
    const seen = { ...question, accepted: undefined, reveal: undefined };
    const words = ["dónde", "está", "la", "llave"];
    const given = builtSentence(
      seen,
      words.map((w) => (seen.options ?? []).indexOf(w)),
    );

    assert.equal(given, "¿Dónde está la llave?");
    assert.equal(isRightAnswer(pack, question, given), true);
  });

  it("judges a wrong order wrong", () => {
    const wrong = ["el", "jardín", "está", "en", "el", "gato"];

    assert.equal(isRightAnswer(pack, round, build(wrong, true)), false);
  });
});

describe("roundDeadline: when a round's fuse runs out", () => {
  it("runs the fuse from the prompt's start", () => {
    for (const minigame of [
      "word-strike",
      "gap-guard",
      "multiple-choice",
    ] as const) {
      assert.equal(roundDeadline(minigame, 10_000, 8_000), 18_000);
    }
  });

  it("gives a Listening round the first saying's lead before its fuse runs", () => {
    assert.equal(
      roundDeadline("listening", 10_000, 8_000),
      10_000 + LISTENING.firstSayingMaxMs + 8_000,
    );
  });
});

describe("drawGame: a RANDOM room's game for the next match", () => {
  const pack = getPack("ko-en");
  const room = {
    direction: "toTarget",
    difficulty: "easy",
    raceText: "words",
  } as const;
  const all = ["word-strike", "gap-guard", "multiple-choice"] as const;
  /** Random numbers that land on each index of `n` in turn. */
  const each = (n: number) =>
    Array.from({ length: n }, (_, i) => () => (i + 0.5) / n);

  it("only draws ticked games", () => {
    for (let i = 0; i < 50; i++) {
      const game = drawGame(pack, room, ["word-strike", "gap-guard"], null);

      assert.ok(game === "word-strike" || game === "gap-guard");
    }
  });

  it("can draw each ticked game", () => {
    const drawn = new Set(
      each(3).map((r) => drawGame(pack, room, all, null, r)),
    );

    assert.deepEqual([...drawn].sort(), [...all].sort());
  });

  it("never draws the game just played when another can deal", () => {
    for (const r of each(2)) {
      assert.notEqual(drawGame(pack, room, all, "gap-guard", r), "gap-guard");
    }

    for (let i = 0; i < 50; i++) {
      assert.equal(
        drawGame(pack, room, ["word-strike", "gap-guard"], "gap-guard"),
        "word-strike",
      );
    }
  });

  it("skips a ticked game with nothing to deal", () => {
    const noGaps = withoutGaps(pack);

    for (const r of each(2)) {
      assert.notEqual(drawGame(noGaps, room, all, null, r), "gap-guard");
    }
  });

  it("repeats the game just played when it is the only one that can deal", () => {
    assert.equal(
      drawGame(
        withoutGaps(pack),
        room,
        ["word-strike", "gap-guard"],
        "word-strike",
      ),
      "word-strike",
    );
  });

  it("draws nothing when no ticked game can deal", () => {
    assert.equal(drawGame(withoutGaps(pack), room, ["gap-guard"], null), null);
  });
});

describe("canDealRandom: the at-least-two rule", () => {
  const pack = getPack("ko-en");
  const room = {
    direction: "toTarget",
    difficulty: "easy",
    raceText: "words",
  } as const;

  it("takes two or more dealable games", () => {
    assert.equal(canDealRandom(pack, room, ["word-strike", "gap-guard"]), true);
    assert.equal(
      canDealRandom(pack, room, [
        "word-strike",
        "gap-guard",
        "multiple-choice",
      ]),
      true,
    );
  });

  it("refuses fewer than two games", () => {
    assert.equal(canDealRandom(pack, room, ["word-strike"]), false);
    assert.equal(canDealRandom(pack, room, []), false);
  });

  it("refuses the same game ticked twice", () => {
    assert.equal(
      canDealRandom(pack, room, ["word-strike", "word-strike"]),
      false,
    );
  });

  it("refuses a ticked game with nothing to deal", () => {
    assert.equal(
      canDealRandom(withoutGaps(pack), room, ["word-strike", "gap-guard"]),
      false,
    );
  });
});

describe("settingsChange for a RANDOM room", () => {
  const pack = getPack("ko-en");
  const ticked = ["word-strike", "gap-guard"] as const;

  it("keeps the ticked games and cancels both REMATCH presses", () => {
    const change = settingsChange(pack, {
      ...gapRoom,
      randomGames: [...ticked],
    });

    assert.deepEqual(change.randomGames, ticked);
    assert.equal(change.p1Rematch, false);
    assert.equal(change.p2Rematch, false);
  });

  it("clears the ticked games for a room with one fixed game", () => {
    assert.equal(
      settingsChange(pack, { ...gapRoom, randomGames: null }).randomGames,
      null,
    );
  });
});

describe("settleChoice: the room a maker's choice makes", () => {
  const pack = getPack("ko-en");

  it("keeps one fixed game as picked", () => {
    assert.deepEqual(settleChoice(pack, { ...gapRoom, random: null }, null), {
      ...gapRoom,
      randomGames: null,
    });
  });

  it("refuses a fixed game with nothing to deal", () => {
    assert.equal(
      settleChoice(withoutGaps(pack), { ...gapRoom, random: null }, null),
      null,
    );
  });

  it("draws a RANDOM room's game from its ticked games", () => {
    const ticked = ["gap-guard", "multiple-choice"] as const;

    for (let i = 0; i < 20; i++) {
      const settled = settleChoice(
        pack,
        { ...wordRoom, random: ticked },
        "multiple-choice",
      );

      assert.equal(settled?.minigame, "gap-guard");
      assert.deepEqual(settled.randomGames, ticked);
    }
  });

  it("refuses RANDOM with fewer than two dealable games", () => {
    assert.equal(
      settleChoice(pack, { ...wordRoom, random: ["gap-guard"] }, null),
      null,
    );
    assert.equal(
      settleChoice(
        withoutGaps(pack),
        { ...wordRoom, random: ["word-strike", "gap-guard"] },
        null,
      ),
      null,
    );
  });
});

describe("shownTicks: the game cards a RANDOM picker shows ticked", () => {
  const pack = getPack("ko-en");
  const room = {
    direction: "toTarget",
    difficulty: "easy",
    raceText: "words",
  } as const;
  const all = [
    "word-strike",
    "gap-guard",
    "multiple-choice",
    "listening",
  ] as const;
  const dealableIn = (p: LanguagePack) => (minigame: VersusMinigameId) =>
    canDeal(p, { ...room, minigame });

  it("shows the remembered ticks", () => {
    assert.deepEqual(
      shownTicks(dealableIn(pack), ["word-strike", "gap-guard"]),
      ["word-strike", "gap-guard"],
    );
  });

  it("unticks a game with nothing to deal", () => {
    assert.deepEqual(shownTicks(dealableIn(withoutGaps(pack)), all), [
      "word-strike",
      "multiple-choice",
      "listening",
    ]);
  });

  it("unticks a game this browser can't play: Listening with no voice", () => {
    assert.deepEqual(
      shownTicks((m) => m !== "listening" && dealableIn(pack)(m), all),
      ["word-strike", "gap-guard", "multiple-choice"],
    );
  });

  it("ticks every dealable game when fewer than two remembered ones can deal", () => {
    assert.deepEqual(
      shownTicks(dealableIn(withoutGaps(pack)), ["word-strike", "gap-guard"]),
      [
        "word-strike",
        "multiple-choice",
        "matching-pairs",
        "typing-race",
        "listening",
      ],
    );
  });
});

describe("isSameChoice: whether PLAYER 1's pick changes anything", () => {
  const random = ["word-strike", "gap-guard"] as const;

  it("is the same for equal settings and ticks, whatever game RANDOM drew", () => {
    assert.equal(
      isSameChoice({ ...gapRoom, random: null }, { ...gapRoom }),
      true,
    );
    assert.equal(
      isSameChoice(
        { ...gapRoom, random },
        { ...wordRoom, random: ["word-strike", "gap-guard"] },
      ),
      true,
    );
    assert.equal(
      isSameChoice(
        { ...gapRoom, random },
        { ...gapRoom, random: ["gap-guard", "word-strike"] },
      ),
      true,
    );
  });

  it("differs on the game, difficulty, direction or ticks", () => {
    assert.equal(isSameChoice(gapRoom, wordRoom), false);
    assert.equal(
      isSameChoice(gapRoom, { ...gapRoom, difficulty: "hard" }),
      false,
    );
    assert.equal(
      isSameChoice(gapRoom, { ...gapRoom, direction: "toBase" }),
      false,
    );
    assert.equal(isSameChoice(gapRoom, { ...gapRoom, random }), false);
    assert.equal(
      isSameChoice(
        { ...gapRoom, random },
        { ...gapRoom, random: [...random, "multiple-choice"] },
      ),
      false,
    );
  });
});

describe("settleChoice keeps a RANDOM room's drawn game when only the direction changes", () => {
  const pack = getPack("ko-en");
  const ticked = ["word-strike", "gap-guard", "multiple-choice"] as const;
  const current = { ...wordRoom, randomGames: [...ticked] };

  it("keeps the drawn game for a direction flip", () => {
    for (let i = 0; i < 20; i++) {
      assert.equal(
        settleChoice(
          pack,
          { ...wordRoom, direction: "toBase", random: ticked },
          null,
          current,
        )?.minigame,
        "word-strike",
      );
    }
  });

  it("draws again when the ticks change", () => {
    const drawn = new Set(
      Array.from(
        { length: 40 },
        () =>
          settleChoice(
            pack,
            { ...wordRoom, random: ["gap-guard", "multiple-choice"] },
            null,
            current,
          )?.minigame,
      ),
    );

    assert.equal(drawn.has("word-strike"), false);
  });
});
