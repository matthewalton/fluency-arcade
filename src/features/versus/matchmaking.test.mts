/**
 * Unit tests for FIND OPPONENT's pairing (ADR 0012, Matchmaking): which
 * open room a searcher tries first, and how a seat is taken in one.
 *
 *   pnpm test
 */
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { VERSUS } from "../../config/game.ts";
import {
  botOfferHref,
  makerPresence,
  moveToOlder,
  searchOrder,
  seatInFirst,
} from "./matchmaking.ts";

const at = (minute: number) => new Date(Date.UTC(2026, 11, 4, 12, minute));
const open = (
  id: string,
  minute: number,
  more: Partial<{
    minigame: "word-strike" | "gap-guard";
    randomGames: ("word-strike" | "gap-guard")[] | null;
    difficulty: "easy" | "normal" | "hard";
  }> = {},
) => ({
  id,
  openSince: at(minute),
  minigame: "word-strike" as const,
  randomGames: null,
  difficulty: "normal" as const,
  ...more,
});
const wordStrike = {
  minigame: "word-strike",
  random: null,
  difficulty: "normal",
} as const;

describe("searchOrder", () => {
  it("tries the oldest open room first", () => {
    const rooms = [open("b", 5), open("a", 1), open("c", 9)];

    assert.deepEqual(
      searchOrder(rooms, wordStrike).map((r) => r.id),
      ["a", "b", "c"],
    );
  });

  it("tries rooms with the same game and difficulty first, oldest first, then any", () => {
    const rooms = [
      open("hard", 1, { difficulty: "hard" }),
      open("gap", 2, { minigame: "gap-guard" }),
      open("same-new", 7),
      open("same-old", 4),
    ];

    assert.deepEqual(
      searchOrder(rooms, wordStrike).map((r) => r.id),
      ["same-old", "same-new", "hard", "gap"],
    );
  });

  it("counts a RANDOM room as the same game only with the same ticked games", () => {
    const rooms = [
      open("one-game", 1),
      open("other-ticks", 2, { randomGames: ["word-strike"] }),
      open("same-ticks", 3, { randomGames: ["gap-guard", "word-strike"] }),
    ];

    assert.deepEqual(
      searchOrder(rooms, {
        ...wordStrike,
        random: ["word-strike", "gap-guard"],
      }).map((r) => r.id),
      ["same-ticks", "one-game", "other-ticks"],
    );
  });
});

describe("seatInFirst", () => {
  /** A fake of the server's side: who is present, and which seats are still free. */
  const server = (
    present: Record<string, "present" | "absent" | "unknown">,
    free: string[],
  ) => {
    const closed: string[] = [];
    const tried: string[] = [];

    return {
      closed,
      tried,
      ports: {
        presence: (r: { id: string }) =>
          Promise.resolve(present[r.id] ?? "absent"),
        close: (r: { id: string }) => {
          closed.push(r.id);

          return Promise.resolve();
        },
        take: (r: { id: string }) => {
          tried.push(r.id);

          return Promise.resolve(
            free.includes(r.id) ? `seat in ${r.id}` : null,
          );
        },
      },
    };
  };
  const rooms = [{ id: "a" }, { id: "b" }, { id: "c" }];

  it("takes the first room whose maker is present", async () => {
    const s = server({ a: "present", b: "present" }, ["a", "b"]);

    assert.equal(await seatInFirst(rooms, s.ports), "seat in a");
    assert.deepEqual(s.tried, ["a"]);
  });

  it("closes a room whose maker has gone, and tries the next", async () => {
    const s = server({ a: "absent", b: "present" }, ["a", "b"]);

    assert.equal(await seatInFirst(rooms, s.ports), "seat in b");
    assert.deepEqual(s.closed, ["a"]);
    assert.deepEqual(s.tried, ["b"]);
  });

  it("skips a room whose maker can't be told present yet, without closing it", async () => {
    const s = server({ a: "unknown", b: "present" }, ["a", "b"]);

    assert.equal(await seatInFirst(rooms, s.ports), "seat in b");
    assert.deepEqual(s.closed, []);
  });

  it("tries the next room when another searcher took the seat first", async () => {
    const s = server({ a: "present", b: "present" }, ["b"]);

    assert.equal(await seatInFirst(rooms, s.ports), "seat in b");
    assert.deepEqual(s.tried, ["a", "b"]);
  });

  it("is null when no room has a free seat with its maker present", async () => {
    const s = server({ a: "absent", b: "present", c: "unknown" }, []);

    assert.equal(await seatInFirst(rooms, s.ports), null);
  });
});

describe("makerPresence", () => {
  const since = at(0);
  const later = (ms: number) => new Date(since.getTime() + ms);

  it("is present when the maker's seat is on the room's channel", () => {
    assert.equal(
      makerPresence(since, new Set(["p1-seat"]), "p1-seat", later(60_000)),
      "present",
    );
  });

  it("is absent when the maker's seat has gone from the channel", () => {
    assert.equal(
      makerPresence(since, new Set(["p2-seat"]), "p1-seat", later(60_000)),
      "absent",
    );
  });

  it("is unknown for a room just made, whose maker may still be connecting", () => {
    assert.equal(
      makerPresence(since, new Set(), "p1-seat", later(VERSUS.openGraceMs - 1)),
      "unknown",
    );
  });

  it("is unknown when presence couldn't be read", () => {
    assert.equal(
      makerPresence(since, null, "p1-seat", later(60_000)),
      "unknown",
    );
  });
});

describe("moveToOlder", () => {
  /** A waiter's own open room, and the server's side of moving it. */
  const waiter = (stillOpen = true) => {
    const log: string[] = [];

    return {
      log,
      ports: {
        presence: () => Promise.resolve("present" as const),
        close: (r: { id: string }) => {
          log.push(`close ${r.id}`);

          return Promise.resolve();
        },
        take: (r: { id: string }) => {
          log.push(`take ${r.id}`);

          return Promise.resolve(r.id === "full" ? null : `seat in ${r.id}`);
        },
        retire: () => {
          log.push("retire mine");

          return Promise.resolve(stillOpen);
        },
        reopen: () => {
          log.push("reopen mine");

          return Promise.resolve();
        },
        closeMine: () => {
          log.push("close mine");

          return Promise.resolve();
        },
      },
    };
  };
  const mine = { id: "mine", openSince: at(5) };

  it("moves the newer waiter into the older open room, and closes its own", async () => {
    const w = waiter();

    assert.equal(
      await moveToOlder(mine, [{ id: "older", openSince: at(1) }], w.ports),
      "seat in older",
    );
    assert.deepEqual(w.log, ["retire mine", "take older", "close mine"]);
  });

  it("leaves the older waiter where it is, for the newer one to come", async () => {
    const w = waiter();

    assert.equal(
      await moveToOlder(mine, [{ id: "newer", openSince: at(9) }], w.ports),
      null,
    );
    assert.deepEqual(w.log, []);
  });

  it("stays when a stranger took its own room's seat first", async () => {
    const w = waiter(false);

    assert.equal(
      await moveToOlder(mine, [{ id: "older", openSince: at(1) }], w.ports),
      null,
    );
    assert.deepEqual(w.log, ["retire mine"]);
  });

  it("opens its own room again when the older room's seat went first", async () => {
    const w = waiter();

    assert.equal(
      await moveToOlder(mine, [{ id: "full", openSince: at(1) }], w.ports),
      null,
    );
    assert.deepEqual(w.log, ["retire mine", "take full", "reopen mine"]);
  });
});

describe("botOfferHref", () => {
  const search = (href: string) =>
    new URLSearchParams(href.slice(href.indexOf("?") + 1));

  it("opens the bot game that matches the searched difficulty", () => {
    const bots = (["easy", "normal", "hard"] as const).map((difficulty) =>
      search(
        botOfferHref({
          minigame: "gap-guard",
          random: null,
          direction: "toTarget",
          difficulty,
        }),
      ).get("bot"),
    );

    assert.deepEqual(bots, ["pip", "dash", "sage"]);
  });

  it("keeps the game and Word Strike direction", () => {
    const href = botOfferHref({
      minigame: "word-strike",
      random: null,
      direction: "toBase",
      difficulty: "normal",
    });

    assert.ok(href.startsWith("/versus/bot?"));
    assert.equal(search(href).get("game"), "word-strike");
    assert.equal(search(href).get("direction"), "toBase");
    assert.equal(search(href).get("random"), null);
  });

  it("keeps RANDOM's ticked games", () => {
    const href = botOfferHref({
      minigame: "gap-guard",
      random: ["word-strike", "gap-guard"],
      direction: "toTarget",
      difficulty: "hard",
    });

    assert.equal(search(href).get("random"), "word-strike,gap-guard");
  });
});
