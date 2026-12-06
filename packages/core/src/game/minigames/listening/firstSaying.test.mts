/**
 * Unit tests for Listening's first saying, as React mounts the round.
 *
 *   pnpm test
 */
import assert from "node:assert/strict";
import { afterEach, beforeEach, describe, it, mock } from "node:test";

import { startFirstSaying } from "./firstSaying.ts";

describe("startFirstSaying", () => {
  beforeEach(() => {
    mock.timers.enable({ apis: ["setTimeout"] });
  });

  afterEach(() => {
    mock.timers.reset();
  });

  it("says the word once when Strict Mode mounts, unmounts and mounts again", () => {
    const calls: string[] = [];
    const speech = {
      say: () => calls.push("say"),
      stop: () => calls.push("stop"),
    };

    const throwaway = startFirstSaying(speech);

    throwaway();
    startFirstSaying(speech);
    mock.timers.tick(0);

    assert.deepEqual(calls, ["say"]);
  });

  it("stops the word when the round ends after it was said", () => {
    const calls: string[] = [];
    const end = startFirstSaying({
      say: () => calls.push("say"),
      stop: () => calls.push("stop"),
    });

    mock.timers.tick(0);
    end();

    assert.deepEqual(calls, ["say", "stop"]);
  });
});
