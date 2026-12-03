"use client";

import { useEffect, useRef } from "react";

import { FuseBar } from "@/components/FuseBar";
import { wordBreakStyle } from "@/components/LangSpan";
import { Button } from "@/components/ui/Button";
import { ChoiceButton, type ChoiceMark } from "@/components/ui/ChoiceButton";
import { strings } from "@/i18n/strings";
import { useFitHeight } from "@/lib/useFitText";

import type { LangText, PlayAreaProps, Round } from "../types";
import { choiceMark, useChoiceKeys } from "./ChoiceControls";
import { ListenIcon } from "./ListenIcon";
import { ListeningFeedback, VERSUS_TONES } from "./ListeningFeedback";
import { useSpokenWord } from "./useSpokenWord";

import styles from "./listening.module.css";

const NO_OPTIONS: string[] = [];

/**
 * Listening's board while a round is on (design round 32, layout E): the
 * REPLAY column with the fuse under it beside the four meanings; on a portrait
 * screen the column sits on top. The outcome takes the column's place; in
 * versus, so does the locked line once this player is out of the round.
 */
export function ListeningPlayArea(props: PlayAreaProps) {
  const { rounds, outcome } = props.state;

  // Keyed by the round's number, so each round is said afresh.
  return <ListeningRound key={rounds.length - (outcome ? 1 : 0)} {...props} />;
}

function ListeningRound({
  state,
  pack,
  fuseLit,
  onSubmit,
  onSpoken,
  locked = false,
  band,
}: PlayAreaProps) {
  const { round, phase, outcome, promptSpoken } = state;
  // Versus: after a pick the meanings stay frozen until the round's result arrives.
  const live = phase === "playing" && !locked;
  const options = round.options ?? NO_OPTIONS;
  const meaningsRef = useRef<HTMLDivElement>(null);
  const { speaking, say, voiceless } = useSpokenWord(
    round.prompt,
    pack.meta.target.voices,
    onSpoken,
  );

  useChoiceKeys(meaningsRef, live, options, onSubmit);

  useSpaceReplay(live, say);

  return (
    <div className={styles.play}>
      <div className={styles.side}>
        {outcome && phase === "resolving" ? (
          <ListeningFeedback state={state} outcome={outcome} band={band} />
        ) : (
          <>
            {band ? (
              <div
                role="status"
                className={`${styles.feedback} ${VERSUS_TONES[band.tone]}`}
              >
                <span className={styles.feedbackLabel}>{band.label}</span>
              </div>
            ) : (
              <ReplayButton
                word={round.prompt}
                speaking={speaking}
                voiceless={voiceless}
                live={live}
                say={say}
              />
            )}
            <FuseBar
              lit={fuseLit}
              active
              waiting={!promptSpoken}
              className={styles.fuse}
            />
          </>
        )}
      </div>
      <div
        ref={meaningsRef}
        role="group"
        aria-label={strings.listening.meaningsLabel}
        className={styles.meanings}
      >
        {options.map((option, i) => (
          <Meaning
            key={`${round.promptId}-${option}`}
            round={round}
            option={option}
            n={i + 1}
            mark={choiceMark(option, round, outcome)}
            live={live}
            onSubmit={onSubmit}
          />
        ))}
      </div>
    </div>
  );
}

/** Space says the word again; it never presses the focused meaning. */
function useSpaceReplay(live: boolean, say: () => void) {
  useEffect(() => {
    if (!live) {
      return;
    }

    const onKey = (e: globalThis.KeyboardEvent) => {
      if (e.key === " ") {
        e.preventDefault();

        if (!e.repeat) {
          say();
        }
      }
    };

    window.addEventListener("keydown", onKey);

    return () => window.removeEventListener("keydown", onKey);
  }, [live, say]);
}

/** REPLAY: says the word again. With no voice for the language, the word is written where the speaker was, so the round can still be played. */
function ReplayButton({
  word,
  speaking,
  voiceless,
  live,
  say,
}: {
  word: LangText;
  speaking: boolean;
  voiceless: boolean;
  live: boolean;
  say: () => void;
}) {
  return (
    <Button
      silent
      className={`${styles.replay} ${speaking ? styles.saying : ""}`}
      aria-label={voiceless ? undefined : strings.listening.replayAria}
      aria-disabled={!live}
      onClick={live ? say : undefined}
    >
      {voiceless ? (
        <span
          className={styles.writtenPrompt}
          lang={word.lang}
          dir={word.dir}
          style={wordBreakStyle(word)}
        >
          {word.text}
        </span>
      ) : (
        <ListenIcon saying={speaking} className={styles.speaker} />
      )}
      <span>{strings.listening.replay}</span>
    </Button>
  );
}

/** One meaning row: it wraps a long meaning, and steps its text down rather than cut it off. */
function Meaning({
  round,
  option,
  n,
  mark,
  live,
  onSubmit,
}: {
  round: Round;
  option: string;
  n: number;
  mark: ChoiceMark | undefined;
  live: boolean;
  onSubmit: (answer: string) => void;
}) {
  const textRef = useRef<HTMLSpanElement | null>(null);

  useFitHeight(textRef, [option]);

  return (
    <ChoiceButton
      keyNumber={n}
      mark={mark}
      className={`${styles.meaning} ${mark ? styles.marked : ""}`}
      keyClassName={styles.key}
      lang={round.answerLang.code}
      dir={round.answerLang.dir}
      disabled={!live}
      onClick={() => onSubmit(option)}
    >
      <span ref={textRef} className={styles.meaningText}>
        {option}
      </span>
    </ChoiceButton>
  );
}
