/**
 * Unit tests for the versus room channel: dev rooms never share a channel with prod rooms.
 *
 *   pnpm test
 */
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  cleanCode,
  hasForfeitedMatch,
  isRoomSnapshot,
  isRoomView,
  mayChangeSettings,
  roomChannel,
  seatClientId,
  sincePlayed,
  snapshotSeq,
} from "./versus.ts";

describe("cleanCode", () => {
  it("keeps all four letters of a pasted code with a space or dash in it (#720)", () => {
    assert.equal(cleanCode(" BKTR"), "BKTR");
    assert.equal(cleanCode("bk tr"), "BKTR");
    assert.equal(cleanCode("BK-TR"), "BKTR");
  });

  it("cuts a longer text to the code's length", () => {
    assert.equal(cleanCode("BKTRX"), "BKTR");
  });
});

describe("roomChannel", () => {
  it("names the room's channel inside the Ably key's versus:*", () => {
    assert.equal(roomChannel("ABCD"), "versus:ABCD");
  });

  it("gives a seat's client id the same channel as its room", () => {
    assert.ok(seatClientId("ABCD", "p1").startsWith(`${roomChannel("ABCD")}:`));
  });
});

describe("hasForfeitedMatch", () => {
  const round = { n: 1 };

  it("is false while nobody has left", () => {
    assert.equal(hasForfeitedMatch({ forfeit: null, rounds: [round] }), false);
  });

  it("is true when a player left a match that has a round", () => {
    assert.equal(hasForfeitedMatch({ forfeit: "p2", rounds: [round] }), true);
  });

  it("stays on the waiting room when the host leaves a room nobody joined", () => {
    assert.equal(hasForfeitedMatch({ forfeit: "p1", rounds: [] }), false);
  });
});

describe("mayChangeSettings", () => {
  const waiting = { seat: "p1", joined: false, won: false, left: [] } as const;

  it("lets PLAYER 1 change settings while nobody has joined", () => {
    assert.equal(mayChangeSettings(waiting), true);
  });

  it("never lets PLAYER 2 change them", () => {
    assert.equal(mayChangeSettings({ ...waiting, seat: "p2" }), false);
    assert.equal(
      mayChangeSettings({ seat: "p2", joined: true, won: true, left: [] }),
      false,
    );
  });

  it("refuses once PLAYER 2 is in and the match is being played", () => {
    assert.equal(mayChangeSettings({ ...waiting, joined: true }), false);
  });

  it("lets PLAYER 1 change them at game over with both players in", () => {
    assert.equal(
      mayChangeSettings({ seat: "p1", joined: true, won: true, left: [] }),
      true,
    );
  });

  it("refuses once a player has left", () => {
    assert.equal(
      mayChangeSettings({ seat: "p1", joined: true, won: true, left: ["p2"] }),
      false,
    );
    assert.equal(mayChangeSettings({ ...waiting, left: ["p1"] }), false);
  });
});

describe("snapshotSeq", () => {
  const over = {
    match: 1,
    settingsChanges: 0,
    joined: true,
    rematch: 2,
    left: 0,
    rounds: [
      { answered: 2, decided: true },
      { answered: 1, decided: true },
    ],
  };

  it("grows when a settings change cancels both REMATCH presses", () => {
    assert.ok(
      snapshotSeq({ ...over, settingsChanges: 1, rematch: 0 }) >
        snapshotSeq(over),
    );
  });

  it("grows when a waiting room changes settings, though no count moves", () => {
    const waiting = { ...over, joined: false, rematch: 0, rounds: [] };

    assert.ok(
      snapshotSeq({ ...waiting, settingsChanges: 1 }) > snapshotSeq(waiting),
    );
  });

  it("grows with each answer and decided round", () => {
    const later = {
      ...over,
      rematch: 0,
      rounds: [...over.rounds, { answered: 0, decided: false }],
    };

    assert.ok(
      snapshotSeq(later) > snapshotSeq({ ...later, rounds: over.rounds }),
    );
  });

  it("puts a rematch above anything the last match reached", () => {
    const next = {
      ...over,
      match: 2,
      rematch: 0,
      rounds: [{ answered: 0, decided: false }],
    };

    assert.ok(snapshotSeq(next) > snapshotSeq(over));
  });
});

describe("sincePlayed: what PLAYER 1 changed since the match shown was played", () => {
  const played = { minigame: "word-strike", direction: "toTarget" } as const;
  const room = { ...played, played, random: null, settingsChanges: 2 };
  const randomRoom = {
    ...room,
    random: ["word-strike", "gap-guard"] as const,
  };

  it("is nothing while the room still plays what was played", () => {
    assert.equal(sincePlayed(room, 2), null);
  });

  it("is the game once the room plays another, even after a reload", () => {
    assert.equal(sincePlayed({ ...room, minigame: "gap-guard" }, 2), "game");
    assert.equal(
      sincePlayed({ ...room, minigame: "gap-guard", settingsChanges: 3 }, 2),
      "game",
    );
  });

  it("is the settings once the direction flips, even after a reload", () => {
    assert.equal(sincePlayed({ ...room, direction: "toBase" }, 2), "settings");
  });

  it("is the settings once another change lands since the browser saw the match", () => {
    assert.equal(sincePlayed({ ...room, settingsChanges: 3 }, 2), "settings");
  });

  it("is nothing when a RANDOM room drew its next game at game over", () => {
    assert.equal(
      sincePlayed({ ...randomRoom, minigame: "gap-guard" }, 2),
      null,
    );
  });

  it("is the settings when PLAYER 1 changes a RANDOM room's ticks", () => {
    assert.equal(
      sincePlayed(
        { ...randomRoom, minigame: "gap-guard", settingsChanges: 3 },
        2,
      ),
      "settings",
    );
  });
});

describe("isRoomSnapshot", () => {
  it("accepts a snapshot, which carries its seq", () => {
    assert.equal(isRoomSnapshot({ seq: 3, players: {} }), true);
  });

  it("rejects anything else the live line might carry", () => {
    assert.equal(isRoomSnapshot(null), false);
    assert.equal(isRoomSnapshot("room"), false);
    assert.equal(isRoomSnapshot({}), false);
    assert.equal(isRoomSnapshot({ seq: "3" }), false);
  });
});

describe("isRoomView", () => {
  it("accepts a refusal and a seat's view", () => {
    assert.equal(isRoomView({ ok: false, error: "missing" }), true);
    assert.equal(
      isRoomView({ ok: true, seat: "p2", snapshot: { seq: 3 } }),
      true,
    );
  });

  it("rejects anything else the room's URL might answer", () => {
    assert.equal(isRoomView(null), false);
    assert.equal(isRoomView("<html>"), false);
    assert.equal(isRoomView({ ok: false }), false);
    assert.equal(
      isRoomView({ ok: true, seat: "p3", snapshot: { seq: 1 } }),
      false,
    );
    assert.equal(isRoomView({ ok: true, seat: "p1", snapshot: {} }), false);
  });
});
