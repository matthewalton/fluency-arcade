"use client";

import { FeedbackBand } from "@/components/FeedbackBand";
import { FuseBar } from "@/components/FuseBar";
import { wordBreakStyle } from "@/components/LangSpan";
import { Button } from "@/components/ui/Button";
import { strings } from "@/i18n/strings";

import type { PlayAreaProps } from "../types";
import { BuiltSentence } from "./BuiltSentence";
import { writtenOrder } from "./sentenceBuildingRounds";
import { useSentenceTiles } from "./useSentenceTiles";
import { WordBank } from "./WordBank";

import game from "@/components/game.module.css";

import styles from "./sentence.module.css";

/**
 * Sentence building's board while a round is on (design canvas, design C): the
 * line to translate, the sentence being built and the fuse, over a strip of the
 * words to place and CHECK. The right or wrong band covers the strip.
 */
export function SentencePlayArea(props: PlayAreaProps) {
  const { rounds, outcome } = props.state;

  // Keyed by the round's number, so each round starts with nothing placed.
  return <SentenceRound key={rounds.length - (outcome ? 1 : 0)} {...props} />;
}

function SentenceRound({ state, pack, fuseLit, onSubmit }: PlayAreaProps) {
  const { round, phase } = state;
  const live = phase === "playing";
  const { placed, complete, tileRefs, checkRef, place, takeBack, check } =
    useSentenceTiles(round.options ?? [], live, onSubmit);
  const gap = pack.gaps.find((g) => g.id === round.promptId);
  const { outcome } = state;
  const written =
    gap && outcome?.reason === "correct" && outcome.given
      ? writtenOrder(gap, outcome.given)
      : undefined;

  return (
    <>
      <div className={styles.play}>
        <p
          className={styles.prompt}
          lang={round.prompt.lang}
          dir={round.prompt.dir}
          style={wordBreakStyle(round.prompt)}
        >
          {round.prompt.text}
        </p>
        <BuiltSentence
          round={round}
          placed={placed}
          outcome={outcome}
          written={written}
          onTakeBack={takeBack}
        />
        <FuseBar lit={fuseLit} active />
      </div>
      <div className={styles.strip}>
        <WordBank
          round={round}
          placed={placed}
          live={live}
          tileRefs={tileRefs}
          onPlace={place}
        />
        <Button
          ref={checkRef}
          variant="primary"
          className={`${game.goldButton} ${styles.check}`}
          aria-disabled={!live || !complete}
          onClick={check}
        >
          {strings.sentence.check}
        </Button>
        <FeedbackBand state={state} pack={pack} cover />
      </div>
    </>
  );
}
