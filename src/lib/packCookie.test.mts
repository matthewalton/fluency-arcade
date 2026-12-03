/**
 * Unit tests for reading the chosen language pack from the `wd-pack` cookie
 * or, once, from this browser's old storage (ADR 0011).
 *
 *   pnpm test
 */
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { knownPackId } from "./packCookie.ts";

describe("knownPackId", () => {
  const ids = ["ko-en", "es-en"];

  it("keeps a pack id that is one of the packs", () => {
    assert.equal(knownPackId("es-en", ids), "es-en");
  });

  it("is null when nothing is stored or the id is unknown", () => {
    assert.equal(knownPackId(undefined, ids), null);
    assert.equal(knownPackId(null, ids), null);
    assert.equal(knownPackId("", ids), null);
    assert.equal(knownPackId("xx-yy", ids), null);
    assert.equal(knownPackId("ES-EN", ids), null);
  });
});
