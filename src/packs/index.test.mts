/**
 * Unit tests for how the registry loads a pack's words and gaps.
 *
 *   pnpm test
 */
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  getPackShell,
  listPacks,
  listPacksFor,
  loadedPack,
  loadPack,
  onPackLoaded,
} from "./index.ts";

describe("loadPack", () => {
  it("shares one fetch per pack, and announces its arrival once", async () => {
    assert.equal(loadedPack("fr-en"), null);
    let announced = 0;
    const off = onPackLoaded(() => announced++);
    const [a, b] = [loadPack("fr-en"), loadPack("fr-en")];

    assert.equal(a, b, "same promise");
    const pack = await a;

    assert.equal(await b, pack);
    off();
    assert.equal(announced, 1);
    assert.equal(loadedPack("fr-en"), pack);
    assert.deepEqual(pack.meta, getPackShell("fr-en").meta);
    assert.ok(pack.words.length > 0 && pack.gaps.length > 0);
  });

  it("throws for an unknown pack", () => {
    assert.throws(() => loadPack("xx-yy"), /Unknown language pack/);
  });
});

describe("listPacks", () => {
  it("lists English for Korean speakers, now its Korean interface text is in", async () => {
    assert.ok(listPacks().some((p) => p.id === "en-ko"));
    assert.equal(getPackShell("en-ko").meta.base.code, "ko");
    assert.ok((await loadPack("en-ko")).words.length >= 600);
  });
});

describe("listPacksFor", () => {
  it("lists only the packs taught from the player language", () => {
    assert.deepEqual(
      listPacksFor("ko").map((p) => p.id),
      ["en-ko"],
    );
    assert.deepEqual(
      listPacksFor("en")
        .map((p) => p.id)
        .sort(),
      ["es-en", "fr-en", "ja-en", "ko-en", "pl-en", "zh-en"],
    );
  });
});
