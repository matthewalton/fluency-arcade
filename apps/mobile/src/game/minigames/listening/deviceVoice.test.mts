/**
 * Unit tests for reading the device's voices (expo-speech's) as core's voice
 * rules do, so Listening picks the voice the web would.
 *
 *   pnpm test
 */
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { voiceFor } from "@fluency-arcade/core/features/sound/voices";

import { toVoiceLike } from "./deviceVoice.ts";

const KOREAN = [{ name: "Yuna", gender: "female" } as const];

describe("toVoiceLike", () => {
  it("keeps an iPhone voice's name, language and identifier, which carries its quality", () => {
    assert.deepEqual(
      toVoiceLike({
        identifier: "com.apple.voice.premium.ko-KR.Yuna",
        name: "Yuna",
        language: "ko-KR",
      }),
      {
        identifier: "com.apple.voice.premium.ko-KR.Yuna",
        lang: "ko-KR",
        localService: true,
        name: "Yuna",
        voiceURI: "com.apple.voice.premium.ko-KR.Yuna",
      },
    );
  });

  it("marks an Android network voice as online", () => {
    const voice = toVoiceLike({
      identifier: "ko-kr-x-ism-network",
      name: "ko-kr-x-ism-network",
      language: "ko-KR",
    });

    assert.equal(voice.localService, false);
  });

  it("lets core pick an iPhone's Premium voice over its compact one", () => {
    const voices = ["compact", "premium", "enhanced"].map((q) =>
      toVoiceLike({
        identifier: `com.apple.voice.${q}.ko-KR.Yuna`,
        name: "Yuna",
        language: "ko-KR",
      }),
    );

    assert.equal(
      voiceFor(voices, "ko", KOREAN)?.identifier,
      "com.apple.voice.premium.ko-KR.Yuna",
    );
  });

  it("lets core pick an Android voice on the device over an online one", () => {
    const voices = ["ko-kr-x-ism-network", "ko-kr-x-ism-local"].map((id) =>
      toVoiceLike({
        identifier: id,
        name: id,
        language: "ko-KR",
      }),
    );

    assert.equal(
      voiceFor(voices, "ko", KOREAN)?.identifier,
      "ko-kr-x-ism-local",
    );
  });
});
