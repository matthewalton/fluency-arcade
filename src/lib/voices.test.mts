/**
 * Unit tests for picking Listening's voice.
 *
 *   pnpm test
 */
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { voiceFor } from "./voices.ts";

const voice = (lang: string, localService = true, name = lang) => ({
  lang,
  localService,
  name,
});

describe("voiceFor", () => {
  it("matches the pack's language code to a voice's language tag", () => {
    const voices = [voice("en-US"), voice("es-ES"), voice("fr-FR")];

    assert.equal(voiceFor(voices, "es")?.lang, "es-ES");
    assert.equal(voiceFor(voices, "fr")?.lang, "fr-FR");
  });

  it("reads underscores and any case", () => {
    assert.equal(voiceFor([voice("KO_kr")], "ko")?.lang, "KO_kr");
  });

  it("never takes a language that only starts with the same letters", () => {
    assert.equal(voiceFor([voice("est-EE")], "es"), null);
  });

  it("prefers a voice installed on the device", () => {
    const voices = [voice("es-ES", false, "online"), voice("es-MX", true)];

    assert.equal(voiceFor(voices, "es")?.lang, "es-MX");
  });

  it("prefers an exact tag when the pack names a region", () => {
    const voices = [voice("pt-PT"), voice("pt-BR")];

    assert.equal(voiceFor(voices, "pt-BR")?.lang, "pt-BR");
  });

  it("finds none when no voice speaks the language", () => {
    assert.equal(voiceFor([voice("en-GB"), voice("de-DE")], "ko"), null);
    assert.equal(voiceFor([], "ko"), null);
  });
});
