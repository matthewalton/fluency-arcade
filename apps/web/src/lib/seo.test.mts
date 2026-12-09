/**
 * Unit tests for the SEO texts: titles and descriptions built from the
 * game's name and the packs' languages.
 *
 *   pnpm test
 */
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { DIFFICULTIES } from "@fluency-arcade/core/config/game";
import { MINIGAME_PROMPT_KINDS } from "@fluency-arcade/core/game/minigames/shared/ids";
import { en, type InterfaceText } from "@fluency-arcade/core/i18n/en";
import { createTranslator } from "next-intl";

import {
  INDEXED_PATHS,
  indexedMetadata,
  languageList,
  learnMetadata,
  seoCopy,
} from "./seo.ts";

const messages: InterfaceText = en;
const intl = { t: createTranslator({ locale: "en", messages }), locale: "en" };
const languages = ["Korean", "Spanish", "French"];

describe("languageList", () => {
  it("joins with commas and a final and, as the interface language does", () => {
    assert.equal(languageList(languages, "en"), "Korean, Spanish, and French");
    assert.equal(
      languageList(["Korean", "Spanish"], "en"),
      "Korean and Spanish",
    );
  });

  it("names one language alone", () => {
    assert.equal(languageList(["Korean"], "en"), "Korean");
  });
});

describe("seoCopy", () => {
  it("names every language in the home title and description", () => {
    const copy = seoCopy("Pixel Quiz", [...languages, "Japanese"], intl);

    assert.equal(
      copy.homeTitle,
      "Pixel Quiz · Vocabulary duels in Korean, Spanish, French, and Japanese",
    );
    assert.match(
      copy.descriptions["/"],
      /Korean, Spanish, French, and Japanese/,
    );
  });

  it("takes the game's name from its argument, so a rename changes every text", () => {
    const copy = seoCopy("Glyph Fight", languages, intl);

    assert.match(copy.homeTitle, /^Glyph Fight · /);
    assert.match(copy.descriptions["/"], /^Glyph Fight /);
    assert.match(copy.cardAlt, /^Glyph Fight: /);
    assert.doesNotMatch(JSON.stringify(copy), /Word Duel/);
  });

  it("gives the Single player area's minigame count and names the Gauntlet", () => {
    const copy = seoCopy("Pixel Quiz", languages, intl);
    const count = Object.keys(MINIGAME_PROMPT_KINDS).length;

    assert.equal(
      copy.descriptions["/play"],
      `Duel the CPU rival in ${count} minigames, Word Strike and Gap Guard among them, or run the Gauntlet, at ${DIFFICULTIES.length} difficulty levels.`,
    );
  });

  it("keeps every description to 150 characters or less, and each one different", () => {
    const copy = seoCopy("Pixel Quiz", languages, intl);

    for (const path of INDEXED_PATHS) {
      assert.ok(copy.descriptions[path].length <= 150, path);
    }

    assert.equal(
      new Set(Object.values(copy.descriptions)).size,
      INDEXED_PATHS.length,
    );
  });
});

describe("INDEXED_PATHS", () => {
  it("lists the Privacy Policy and Terms of Service, so the sitemap carries them", () => {
    assert.ok(INDEXED_PATHS.includes("/privacy"));
    assert.ok(INDEXED_PATHS.includes("/terms"));
    assert.ok(INDEXED_PATHS.includes("/credits"));
  });
});

describe("indexedMetadata", () => {
  const copy = seoCopy("Pixel Quiz", languages, intl);

  it("gives an area page its area name and canonical path, and the full title to previews", () => {
    const meta = indexedMetadata(copy, "/play", "Single player");

    assert.equal(meta.title, "Single player");
    assert.deepEqual(meta.alternates, { canonical: "/play" });
    assert.equal(meta.openGraph?.title, "Single player · Pixel Quiz");
    assert.equal(meta.openGraph.url, "/play");
  });

  it("gives / its whole title, untouched by the template", () => {
    const meta = indexedMetadata(copy, "/", copy.homeTitle);

    assert.deepEqual(meta.title, { absolute: copy.homeTitle });
    assert.equal(meta.openGraph?.title, copy.homeTitle);
  });
});

describe("learnMetadata", () => {
  const copy = seoCopy("Pixel Quiz", languages, intl);

  it("gives each language page its own title, description and canonical path", () => {
    const korean = learnMetadata(copy, "Korean", "/learn/korean");
    const spanish = learnMetadata(copy, "Spanish", "/learn/spanish");

    assert.equal(
      korean.title,
      "Learn Korean vocabulary with arcade word games",
    );
    assert.deepEqual(korean.alternates, { canonical: "/learn/korean" });
    assert.equal(
      korean.openGraph?.title,
      "Learn Korean vocabulary with arcade word games · Pixel Quiz",
    );
    assert.equal(korean.openGraph.url, "/learn/korean");
    assert.match(String(korean.description), /Korean/);
    assert.notEqual(korean.description, spanish.description);
  });

  it("keeps the description to 150 characters or less", () => {
    for (const language of languages) {
      assert.ok(
        String(learnMetadata(copy, language, "/learn/x").description).length <=
          150,
        language,
      );
    }
  });
});
