/**
 * Unit tests for how the registry loads a pack's words, gaps and grammar.
 *
 *   pnpm test
 */
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  getPackShell,
  listPacks,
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

  it("loads grammar points with the words, not in the shell every screen bundles", async () => {
    assert.ok(!("grammar" in getPackShell("es-en")));
    assert.ok((await loadPack("es-en")).grammar.length > 0);
  });

  it("throws for an unknown pack", () => {
    assert.throws(() => loadPack("xx-yy"), /Unknown language pack/);
  });
});

describe("listPacks", () => {
  it("lists only packs learned from English, for now (ADR 0023)", () => {
    assert.ok(listPacks().length > 0);

    for (const p of listPacks()) {
      assert.equal(p.base.code, "en", p.id);
    }
  });

  it("hides English for Korean speakers but keeps its content", async () => {
    assert.ok(!listPacks().some((p) => p.id === "en-ko"));
    assert.equal(getPackShell("en-ko").meta.base.code, "ko");
    assert.ok((await loadPack("en-ko")).words.length >= 600);
  });
});
