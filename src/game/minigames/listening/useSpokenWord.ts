"use client";

import {
  useCallback,
  useEffect,
  useEffectEvent,
  useRef,
  useState,
} from "react";

import { LISTENING } from "@/config/game";
import { useVoices } from "@/features/sound/useVoices";
import { voiceForWord } from "@/features/sound/voices";
import { withoutClarifier } from "@/lib/matching";
import type { LanguageInfo } from "@/packs/types";

import type { LangText } from "../../types";
import { startFirstSaying } from "./firstSaying";

/**
 * Says Listening's word with the browser's own speech, once as the round
 * opens and again on each `say`. `onFirstSaid` runs when the first saying ends
 * (or after `firstSayingMaxMs` if the browser never reports it), so the fuse
 * waits for slow voices. Speech plays even with the sound button off: it is
 * the prompt. Mount it once per round.
 */
export function useSpokenWord(
  word: LangText,
  /** The pack's preferred voices for the language, best first. */
  preferred: LanguageInfo["voices"],
  onFirstSaid: () => void,
) {
  const voices = useVoices();
  // Each round mounts saying its word, so it starts out speaking (where the browser can speak).
  const [speaking, setSpeaking] = useState(
    () => typeof speechSynthesis !== "undefined",
  );
  // The latest saying; events from one cut off by a replay are ignored.
  const current = useRef<SpeechSynthesisUtterance | null>(null);
  const firstSaid = useRef(onFirstSaid);

  useEffect(() => {
    firstSaid.current = onFirstSaid;
  }, [onFirstSaid]);

  // One coin per round (the hook mounts once per word): the word is said by
  // the best female or the best male voice, and replays keep the same one.
  const [coin] = useState(Math.random);
  const voice =
    voices && voiceForWord(voices, word.lang, preferred ?? [], () => coin);

  /** Starts a saying. */
  const speak = useCallback(() => {
    if (typeof speechSynthesis === "undefined") {
      firstSaid.current();

      return;
    }

    const utterance = new SpeechSynthesisUtterance(withoutClarifier(word.text));

    utterance.lang = voice?.lang ?? word.lang;
    utterance.voice = voice ?? null;

    const ended = () => {
      if (current.current === utterance) {
        current.current = null;
        setSpeaking(false);
        firstSaid.current();
      }
    };

    utterance.addEventListener("end", ended);
    utterance.addEventListener("error", ended);
    current.current = utterance;
    speechSynthesis.speak(utterance);
  }, [word.text, word.lang, voice]);

  /** A replay: cuts off any saying still going, then says the word again. */
  const say = useCallback(() => {
    setSpeaking(true);

    if (typeof speechSynthesis !== "undefined") {
      speechSynthesis.cancel();
    }

    speak();
  }, [speak]);

  // The first saying, as the round opens; the round's end cuts speech off.
  const sayFirst = useEffectEvent(() => speak());

  useEffect(() => {
    const endFirstSaying = startFirstSaying({
      say: sayFirst,
      stop: () => {
        current.current = null;

        if (typeof speechSynthesis !== "undefined") {
          speechSynthesis.cancel();
        }
      },
    });
    const latest = window.setTimeout(
      () => firstSaid.current(),
      LISTENING.firstSayingMaxMs,
    );

    return () => {
      window.clearTimeout(latest);
      endFirstSaying();
    };
  }, []);

  // The voices are known and none speaks the word's language: it can't be heard.
  const voiceless = voices != null && voice == null;

  return { speaking, say, voiceless };
}
