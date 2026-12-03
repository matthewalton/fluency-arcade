import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { roomActionsReducer, START } from "./roomActions.ts";

describe("roomActionsReducer", () => {
  it("is busy with CREATE ROOM from the press until the reply", () => {
    const pressed = roomActionsReducer(START, {
      type: "start",
      busy: "create",
    });

    assert.deepEqual(pressed, { busy: "create", error: null });
  });

  it("is ready again when the player comes back after leaving for a room", () => {
    const pressed = roomActionsReducer(START, {
      type: "start",
      busy: "create",
    });

    assert.deepEqual(roomActionsReducer(pressed, { type: "left" }), START);
  });

  it("is ready again after joining a room and coming back", () => {
    const pressed = roomActionsReducer(START, { type: "start", busy: "join" });

    assert.deepEqual(roomActionsReducer(pressed, { type: "left" }), START);
  });

  it("stops being busy and shows the error when a request fails", () => {
    const pressed = roomActionsReducer(START, { type: "start", busy: "join" });

    assert.deepEqual(
      roomActionsReducer(pressed, { type: "failed", error: "full" }),
      { busy: null, error: "full" },
    );
  });

  it("clears an old error on the next press", () => {
    const failed = { busy: null, error: "full" } as const;

    assert.deepEqual(
      roomActionsReducer(failed, { type: "start", busy: "create" }),
      {
        busy: "create",
        error: null,
      },
    );
  });
});
