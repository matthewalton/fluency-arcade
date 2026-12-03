"use client";

import { useCallback, useEffect, useRef, useState } from "react";

import { LISTENING } from "@/config/game";
import { useVoices } from "@/lib/useVoices";
import { voiceFor } from "@/lib/voices";

import type { LangText } from "../types";

/**
 * Says Listening's word with the browser's own speech, once as the round
 * opens and again on each `say`. `onFirstSaid` runs when the first saying ends
 * (or after `firstSayingMaxMs` if the browser never reports it), so the fuse
 * waits for slow voices. Speech plays even with the sound button off: it is
 * the prompt. Mount it once per round.
 */
export function useSpokenWord(word: LangText, onFirstSaid: () => void) {
  const voices = useVoices();
  const [speaking, setSpeaking] = useState(false);
  // The latest saying; events from one cut off by a replay are ignored.
  const current = useRef<SpeechSynthesisUtterance | null>(null);
  const firstSaid = useRef(onFirstSaid);

  useEffect(() => {
    firstSaid.current = onFirstSaid;
  }, [onFirstSaid]);

  const voice = voices && voiceFor(voices, word.lang);

  const say = useCallback(() => {
    if (typeof speechSynthesis === "undefined") {
      firstSaid.current();

      return;
    }

    const utterance = new SpeechSynthesisUtterance(word.text);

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
    speechSynthesis.cancel();
    setSpeaking(true);
    speechSynthesis.speak(utterance);
  }, [word.text, word.lang, voice]);

  // The first saying, as the round opens; the round's end cuts speech off.
  const sayRef = useRef(say);

  useEffect(() => {
    sayRef.current = say;
  }, [say]);

  useEffect(() => {
    sayRef.current();
    const latest = window.setTimeout(
      () => firstSaid.current(),
      LISTENING.firstSayingMaxMs,
    );

    return () => {
      window.clearTimeout(latest);
      current.current = null;

      if (typeof speechSynthesis !== "undefined") {
        speechSynthesis.cancel();
      }
    };
  }, []);

  return { speaking, say };
}
