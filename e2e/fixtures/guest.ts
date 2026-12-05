import { test as base } from "@playwright/test";

import { PACK_COOKIE } from "../../src/features/language/packCookie";

/** The language pack the guest has picked: typed in Latin letters, so no keyboard tip. */
export const PACK = "es-en";

/** The voice Listening finds for PACK's language. */
const VOICE_LANG = "es-ES";

/**
 * Speech in the page, faked: one voice for the pack's language, so Listening
 * shows on every browser, and each word "said" at once and kept in
 * `window.e2eSpoken`, so a test knows the word and no sound plays.
 */
function fakeSpeech(lang: string) {
  const spoken: string[] = [];

  class Utterance extends EventTarget {
    lang = "";
    voice: unknown = null;
    rate = 1;
    pitch = 1;
    volume = 1;

    constructor(readonly text: string) {
      super();
    }
  }

  const voice = {
    name: "E2E",
    lang,
    voiceURI: "e2e",
    localService: true,
    default: true,
  };
  const synth = Object.assign(new EventTarget(), {
    speaking: false,
    pending: false,
    paused: false,
    getVoices: () => [voice],
    speak(utterance: Utterance) {
      spoken.push(utterance.text);
      setTimeout(() => utterance.dispatchEvent(new Event("end")));
    },
    cancel() {},
    pause() {},
    resume() {},
  });

  Object.assign(window, { e2eSpoken: spoken });
  Object.defineProperty(window, "speechSynthesis", { value: synth });
  Object.defineProperty(window, "SpeechSynthesisUtterance", {
    value: Utterance,
  });
}

/**
 * A guest who has already picked PACK, so `/` is the hub, with speech faked
 * and Playwright's clock installed: time runs as usual until a test fast
 * forwards it to run a fuse down.
 */
export const test = base.extend<{ guest: undefined }>({
  guest: [
    async ({ context, page, baseURL }, use) => {
      await context.addCookies([
        { name: PACK_COOKIE, value: PACK, url: baseURL },
      ]);
      await context.addInitScript(fakeSpeech, VOICE_LANG);
      await page.clock.install();
      await use(undefined);
    },
    { auto: true },
  ],
});
