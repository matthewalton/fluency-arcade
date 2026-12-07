import { LISTENING } from "@fluency-arcade/core/config/game";
import { voiceFor } from "@fluency-arcade/core/features/sound/voices";
import { useSyncExternalStore } from "react";

const NONE: readonly SpeechSynthesisVoice[] = [];

/** The browser's voices once known, kept for the visit; null until then. */
let known: readonly SpeechSynthesisVoice[] | null = null;

/**
 * Asks the browser for its voices (which primes them) and hears when they
 * arrive: some browsers have them at once, others announce them with
 * `voiceschanged`, and one that has said nothing within `voicesWaitMs` has none.
 */
function subscribe(onChange: () => void): () => void {
  if (typeof speechSynthesis === "undefined") {
    known ??= NONE;
    onChange();

    return () => {};
  }

  const read = () => {
    const voices = speechSynthesis.getVoices();

    if (voices.length > 0) {
      known = voices;
      onChange();
    }
  };
  const giveUp = window.setTimeout(() => {
    if (known === null) {
      known = NONE;
      onChange();
    }
  }, LISTENING.voicesWaitMs);

  read();
  speechSynthesis.addEventListener("voiceschanged", read);

  return () => {
    window.clearTimeout(giveUp);
    speechSynthesis.removeEventListener("voiceschanged", read);
  };
}

/** The browser's speech voices; null while not known yet (and on the server). */
export function useVoices(): readonly SpeechSynthesisVoice[] | null {
  return useSyncExternalStore(
    subscribe,
    () => known,
    () => null,
  );
}

/** Whether the browser has a voice for this language; false until its voices are known, so Listening never shows and then disappears. */
export function useSpeaks(code: string): boolean {
  const voices = useVoices();

  return voices != null && voiceFor(voices, code) != null;
}
