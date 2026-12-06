"use client";

import {
  type ChoiceMark,
  choiceMark,
} from "@fluency-arcade/core/game/minigames/shared/choiceMark";
import type { LangText, Round } from "@fluency-arcade/core/game/types";
import { useTranslations } from "next-intl";
import { useEffect, useEffectEvent, useRef } from "react";

import { wordBreakStyle } from "@/components/LangSpan";
import { Button } from "@/components/ui/Button";
import { ChoiceButton } from "@/components/ui/ChoiceButton";
import { FuseBar } from "@/features/duel/FuseBar";
import { useFitHeight } from "@/lib/useFitText";

import { ListenIcon } from "../../../components/icons/ListenIcon";
import type { PlayAreaProps } from "../../types";
import { useChoiceKeys } from "../shared/ChoiceControls";
import { ListeningBandPanel, ListeningFeedback } from "./ListeningFeedback";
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
  const t = useTranslations();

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
              <ListeningBandPanel band={band} />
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
        aria-label={t("listening.meaningsLabel")}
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
  const sayFromEffect = useEffectEvent(say);

  useEffect(() => {
    if (!live) {
      return;
    }

    const onKey = (e: globalThis.KeyboardEvent) => {
      if (e.key === " ") {
        e.preventDefault();

        if (!e.repeat) {
          sayFromEffect();
        }
      }
    };

    window.addEventListener("keydown", onKey);

    return () => window.removeEventListener("keydown", onKey);
  }, [live]);
}

/** REPLAY: says the word again. With no voice for the language, the column only shows the word, written where the speaker was, so the round can still be played. */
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
  const t = useTranslations();

  return (
    <Button
      silent
      className={`${styles.replay} ${speaking ? styles.saying : ""}`}
      aria-label={voiceless ? undefined : t("listening.replayAria")}
      aria-disabled={!live || voiceless}
      onClick={live && !voiceless ? say : undefined}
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
      {!voiceless && <span>{t("listening.replay")}</span>}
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
