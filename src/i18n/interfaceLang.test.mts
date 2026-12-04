/**
 * Unit tests for picking the interface language from the chosen pack's base
 * language, and for hiding packs whose base has no interface text yet.
 *
 *   pnpm test
 */
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  DEFAULT_INTERFACE_LANG,
  hasInterfaceText,
  interfaceLangFor,
  interfaceWordBreak,
  withInterfaceText,
} from "./interfaceLang.ts";

describe("interfaceLangFor", () => {
  it("is the pack's base language when it has interface text", () => {
    assert.equal(interfaceLangFor("en"), "en");
  });

  it("is Korean for a Korean-base pack", () => {
    assert.equal(interfaceLangFor("ko"), "ko");
  });

  it("is the default before a pack is chosen", () => {
    assert.equal(interfaceLangFor(null), DEFAULT_INTERFACE_LANG);
  });

  it("falls back to the default for a base with no interface text", () => {
    assert.equal(interfaceLangFor("xx"), DEFAULT_INTERFACE_LANG);
  });
});

describe("withInterfaceText", () => {
  it("keeps only packs whose base language has interface text", () => {
    const packs = [
      { id: "ko-en", base: { code: "en" } },
      { id: "en-xx", base: { code: "xx" } },
    ];

    assert.deepEqual(
      withInterfaceText(packs).map((p) => p.id),
      ["ko-en"],
    );
    assert.equal(hasInterfaceText("xx"), false);
  });
});

describe("interfaceWordBreak", () => {
  it("keeps Korean words whole when lines wrap", () => {
    assert.equal(interfaceWordBreak("ko"), "keep-all");
  });

  it("is the normal line breaking for English", () => {
    assert.equal(interfaceWordBreak("en"), "normal");
  });
});
