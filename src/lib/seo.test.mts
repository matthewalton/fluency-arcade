/**
 * Unit tests for the SEO texts: titles and descriptions built from the
 * game's name and the packs' languages.
 *
 *   pnpm test
 */
import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { INDEXED_PATHS, indexedMetadata, languageList, seoCopy } from "./seo.ts";

const languages = ["Korean", "Spanish", "French"];

describe("languageList", () => {
  it("joins with commas and a final and", () => {
    assert.equal(languageList(languages), "Korean, Spanish and French");
    assert.equal(languageList(["Korean", "Spanish"]), "Korean and Spanish");
  });

  it("names one language alone", () => {
    assert.equal(languageList(["Korean"]), "Korean");
  });
});

describe("seoCopy", () => {
  it("names every language in the home title and description", () => {
    const copy = seoCopy("Pixel Quiz", [...languages, "Japanese"]);
    assert.equal(copy.homeTitle, "Pixel Quiz · Vocabulary duels in Korean, Spanish, French and Japanese");
    assert.match(copy.descriptions["/"], /Korean, Spanish, French and Japanese/);
  });

  it("takes the game's name from its argument, so a rename changes every text", () => {
    const copy = seoCopy("Glyph Fight", languages);
    assert.match(copy.homeTitle, /^Glyph Fight · /);
    assert.match(copy.descriptions["/"], /^Glyph Fight /);
    assert.match(copy.cardAlt, /^Glyph Fight: /);
    assert.doesNotMatch(JSON.stringify(copy), /Word Duel/);
  });

  it("keeps every description to 150 characters or less, and each one different", () => {
    const copy = seoCopy("Pixel Quiz", languages);
    for (const path of INDEXED_PATHS) assert.ok(copy.descriptions[path].length <= 150, path);
    assert.equal(new Set(Object.values(copy.descriptions)).size, INDEXED_PATHS.length);
  });
});

describe("INDEXED_PATHS", () => {
  it("lists the Privacy Policy and Terms of Service, so the sitemap carries them", () => {
    assert.ok(INDEXED_PATHS.includes("/privacy"));
    assert.ok(INDEXED_PATHS.includes("/terms"));
  });
});

describe("indexedMetadata", () => {
  const copy = seoCopy("Pixel Quiz", languages);

  it("gives an area page its area name and canonical path, and the full title to previews", () => {
    const meta = indexedMetadata(copy, "/play", "Single player");
    assert.equal(meta.title, "Single player");
    assert.deepEqual(meta.alternates, { canonical: "/play" });
    assert.equal(meta.openGraph?.title, "Single player · Pixel Quiz");
    assert.equal(meta.openGraph?.url, "/play");
  });

  it("gives / its whole title, untouched by the template", () => {
    const meta = indexedMetadata(copy, "/", copy.homeTitle);
    assert.deepEqual(meta.title, { absolute: copy.homeTitle });
    assert.equal(meta.openGraph?.title, copy.homeTitle);
  });
});
