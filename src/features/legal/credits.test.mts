/**
 * Unit tests for the Credits page's lists: every pack and every font it
 * loads is credited, and the libraries come from `package.json`.
 *
 *   pnpm test
 */
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { FONT_CREDITS } from "../../config/credits.ts";
import { listPacks } from "../../packs/index.ts";
import type { PackMeta } from "../../packs/types.ts";
import { libraryCredit, libraryCredits, missingCredits } from "./credits.ts";

const credit = {
  name: "List",
  author: "Someone",
  url: "https://example.com/",
  licence: "CC0",
  usage: "Words.",
};
const pack = (
  id: string,
  family: string,
  credits?: PackMeta["credits"],
): PackMeta => ({
  id,
  credits,
  target: {
    code: "xx",
    name: "Test",
    nativeName: "Test",
    dir: "ltr",
    script: "latin",
  },
  base: {
    code: "en",
    name: "English",
    nativeName: "English",
    dir: "ltr",
    script: "latin",
  },
  flag: [{ fill: "#FFFFFF", rects: [[0, 0, 24, 16]] }],
  fonts: { words: { family, fallback: "sans-serif" } },
});
const fonts = [
  { family: "Round", licence: "OFL", url: "https://example.com/round" },
];

describe("missingCredits", () => {
  it("is empty when every pack has credits and its font a font credit", () => {
    assert.deepEqual(
      missingCredits([pack("aa-en", "Round", [credit])], fonts),
      [],
    );
  });

  it("names a pack with no credits, or an empty list", () => {
    assert.deepEqual(
      missingCredits(
        [pack("aa-en", "Round"), pack("bb-en", "Round", [])],
        fonts,
      ),
      ["aa-en has no credits", "bb-en has no credits"],
    );
  });

  it("names a font a pack loads without a font credit", () => {
    assert.deepEqual(
      missingCredits([pack("aa-en", "Square", [credit])], fonts),
      ["aa-en loads Square, which has no font credit"],
    );
  });

  it("finds nothing missing in the registry", () => {
    assert.deepEqual(missingCredits(listPacks(), FONT_CREDITS), []);
  });
});

describe("libraryCredit", () => {
  it("takes the licence and the homepage", () => {
    assert.deepEqual(
      libraryCredit({
        name: "zod",
        license: "MIT",
        homepage: "https://zod.dev",
      }),
      {
        name: "zod",
        licence: "MIT",
        url: "https://zod.dev",
      },
    );
  });

  it("falls back to the repository, as a web address", () => {
    const url = (repository: unknown) =>
      libraryCredit({ name: "x", license: "MIT", homepage: null, repository })
        .url;

    assert.equal(
      url({ type: "git", url: "git+https://github.com/a/b.git" }),
      "https://github.com/a/b",
    );
    assert.equal(url("a/b"), "https://github.com/a/b");
    assert.equal(url(undefined), null);
  });

  it("shows the licence we use of a dual-licensed package", () => {
    assert.equal(
      libraryCredit({ name: "jszip", license: "(MIT OR GPL-3.0-or-later)" })
        .licence,
      "MIT",
    );
  });
});

describe("libraryCredits", () => {
  it("lists each runtime dependency in package.json, and no dev tool", () => {
    const names = libraryCredits(process.cwd()).map((c) => c.name);

    assert.ok(names.includes("next") && names.includes("jszip"));
    assert.ok(!names.includes("typescript"));
    assert.deepEqual(names, [...names].sort());
  });
});
