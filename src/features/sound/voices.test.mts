/**
 * Unit tests for picking Listening's voice.
 *
 *   pnpm test
 */
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { voiceFor, voiceForWord, voicePair } from "./voices.ts";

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
  const named = (
    name: string,
    lang: string,
    voiceURI = name,
    localService = true,
  ) => ({ name, lang, localService, voiceURI });
  const f = (name: string) => ({ name, gender: "female" as const });
  const m = (name: string) => ({ name, gender: "male" as const });

  it("skips the novelty voices for the language's proper voice", () => {
    const voices = [
      named("Eddy (Korean (South Korea))", "ko-KR"),
      named("Grandma (Korean (South Korea))", "ko-KR"),
      named("Yuna", "ko-KR"),
    ];

    assert.equal(voiceFor(voices, "ko", [f("Yuna")])?.name, "Yuna");
  });

  it("follows the pack's order of preferred voices", () => {
    const voices = [
      named("Amélie", "fr-CA"),
      named("Jacques", "fr-FR"),
      named("Thomas", "fr-FR"),
    ];
    const listed = [m("Thomas"), f("Audrey"), f("Amélie")];

    assert.equal(voiceFor(voices, "fr", listed)?.name, "Thomas");
    assert.equal(voiceFor(voices.slice(0, 2), "fr", listed)?.name, "Amélie");
  });

  it("matches a listed name inside the name a browser reports", () => {
    const voices = [
      named("Microsoft Heami - Korean (Korean)", "ko-KR"),
      named("Microsoft SunHi Online (Natural) - Korean (Korea)", "ko-KR"),
    ];

    assert.equal(
      voiceFor(voices, "ko", [f("Yuna"), f("SunHi"), f("Heami")])?.name,
      "Microsoft SunHi Online (Natural) - Korean (Korea)",
    );
  });

  it("prefers Premium, then Enhanced, then the default of a voice", () => {
    const voices = [
      named("Yuna", "ko-KR", "com.apple.voice.compact.ko-KR.Yuna"),
      named("Yuna (Enhanced)", "ko-KR", "com.apple.voice.enhanced.ko-KR.Yuna"),
      named("Yuna (Premium)", "ko-KR", "com.apple.voice.premium.ko-KR.Yuna"),
    ];

    assert.equal(voiceFor(voices, "ko", [f("Yuna")])?.name, "Yuna (Premium)");
    assert.equal(
      voiceFor(voices.slice(0, 2), "ko", [f("Yuna")])?.name,
      "Yuna (Enhanced)",
    );
  });

  it("takes an unlisted Natural or Google voice, even online, before an older one on the device", () => {
    const voices = [
      named("Microsoft Old - Korean", "ko-KR"),
      named("Microsoft New Online (Natural) - Korean", "ko-KR", "n", false),
    ];

    assert.equal(
      voiceFor(voices, "ko", [f("Yuna")])?.name,
      "Microsoft New Online (Natural) - Korean",
    );
    assert.equal(
      voiceFor(
        [voices[0], named("Google 한국의", "ko-KR", "g", false)],
        "ko",
        [],
      )?.name,
      "Google 한국의",
    );
  });

  it("takes any other proper voice before a novelty voice", () => {
    const voices = [
      named("Rocko (French (France))", "fr-FR"),
      named("Jacques", "fr-FR"),
    ];

    assert.equal(voiceFor(voices, "fr", [m("Thomas")])?.name, "Jacques");
  });

  it("falls back to a novelty voice only when the language has nothing else", () => {
    const voices = [named("Eddy (Korean (South Korea))", "ko-KR")];

    assert.equal(
      voiceFor(voices, "ko", [f("Yuna")])?.name,
      "Eddy (Korean (South Korea))",
    );
  });
});

describe("voicePair and voiceForWord", () => {
  const named = (name: string, lang = "ko-KR") => ({
    name,
    lang,
    localService: true,
  });
  const listed = [
    { name: "Yuna", gender: "female" as const },
    { name: "SunHi", gender: "female" as const },
    { name: "InJoon", gender: "male" as const },
    { name: "Hyunsu", gender: "male" as const },
  ];
  const voices = [
    named("Microsoft Hyunsu - Korean"),
    named("Yuna"),
    named("Microsoft InJoon Online (Natural) - Korean"),
    named("Eddy (Korean (South Korea))"),
  ];

  it("finds the best female and the best male voice", () => {
    const pair = voicePair(voices, "ko", listed);

    assert.equal(pair.female?.name, "Yuna");
    assert.equal(pair.male?.name, "Microsoft InJoon Online (Natural) - Korean");
  });

  it("picks one of the two at random for each word", () => {
    assert.equal(voiceForWord(voices, "ko", listed, () => 0.2)?.name, "Yuna");
    assert.equal(
      voiceForWord(voices, "ko", listed, () => 0.7)?.name,
      "Microsoft InJoon Online (Natural) - Korean",
    );
  });

  it("uses the one there is when the language has only one of them", () => {
    const females = [named("Yuna"), named("Eddy (Korean (South Korea))")];

    assert.equal(voiceForWord(females, "ko", listed, () => 0.9)?.name, "Yuna");
  });

  it("uses the best voice of the language when it has neither", () => {
    const unlisted = [
      named("Eddy (Korean (South Korea))"),
      named("Google 한국의"),
    ];

    assert.equal(
      voiceForWord(unlisted, "ko", listed, () => 0.2)?.name,
      "Google 한국의",
    );
  });

  it("finds none when no voice speaks the language", () => {
    assert.equal(voiceForWord([named("Daniel", "en-GB")], "ko", listed), null);
  });
});
