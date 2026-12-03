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

describe("voiceFor with the pack's preferred voices", () => {
  const named = (name: string, lang: string, voiceURI = name) => ({
    name,
    lang,
    localService: true,
    voiceURI,
  });

  it("skips the novelty voices for the language's proper voice", () => {
    const voices = [
      named("Eddy (Korean (South Korea))", "ko-KR"),
      named("Grandma (Korean (South Korea))", "ko-KR"),
      named("Yuna", "ko-KR"),
    ];

    assert.equal(voiceFor(voices, "ko", ["Yuna"])?.name, "Yuna");
  });

  it("follows the pack's order of preferred voices", () => {
    const voices = [
      named("Amélie", "fr-CA"),
      named("Jacques", "fr-FR"),
      named("Thomas", "fr-FR"),
    ];

    assert.equal(
      voiceFor(voices, "fr", ["Thomas", "Audrey", "Amélie"])?.name,
      "Thomas",
    );
    assert.equal(
      voiceFor(voices.slice(0, 2), "fr", ["Thomas", "Audrey", "Amélie"])?.name,
      "Amélie",
    );
  });

  it("prefers Premium, then Enhanced, then the default of a voice", () => {
    const voices = [
      named("Yuna", "ko-KR", "com.apple.voice.compact.ko-KR.Yuna"),
      named("Yuna (Enhanced)", "ko-KR", "com.apple.voice.enhanced.ko-KR.Yuna"),
      named("Yuna (Premium)", "ko-KR", "com.apple.voice.premium.ko-KR.Yuna"),
    ];

    assert.equal(voiceFor(voices, "ko", ["Yuna"])?.name, "Yuna (Premium)");
    assert.equal(
      voiceFor(voices.slice(0, 2), "ko", ["Yuna"])?.name,
      "Yuna (Enhanced)",
    );
  });

  it("takes any other proper voice before a novelty voice", () => {
    const voices = [
      named("Rocko (French (France))", "fr-FR"),
      named("Jacques", "fr-FR"),
    ];

    assert.equal(voiceFor(voices, "fr", ["Thomas"])?.name, "Jacques");
  });

  it("falls back to a novelty voice only when the language has nothing else", () => {
    const voices = [named("Eddy (Korean (South Korea))", "ko-KR")];

    assert.equal(
      voiceFor(voices, "ko", ["Yuna"])?.name,
      "Eddy (Korean (South Korea))",
    );
  });
});
