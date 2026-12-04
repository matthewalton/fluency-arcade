"use client";

import { wordBreakStyle } from "@/components/LangSpan";
import { Button } from "@/components/ui/Button";
import { FeedbackBand } from "@/features/duel/FeedbackBand";
import { FuseBar } from "@/features/duel/FuseBar";
import { VersusBand } from "@/features/versus/VersusBand.tsx";
import { useStrings } from "@/i18n/StringsProvider";

import type { PlayAreaProps } from "../../types";
import { WordBank } from "../shared/WordBank";
import { BuiltSentence } from "./BuiltSentence";
import { useSentenceTiles } from "./useSentenceTiles";

import game from "@/features/duel/game.module.css";

import styles from "./sentence.module.css";

/**
 * Sentence building's board while a round is on (design canvas, design C): the
 * line to translate, the sentence being built and the fuse, over a strip of the
 * words to place and CHECK. The right or wrong band covers the strip; in
 * versus the versus band does, and the locked line once a wrong CHECK puts
 * this player out of the round.
 */
export function SentencePlayArea(props: PlayAreaProps) {
  const { rounds, outcome } = props.state;

  // Keyed by the round's number, so each round starts with nothing placed.
  return <SentenceRound key={rounds.length - (outcome ? 1 : 0)} {...props} />;
}

function SentenceRound({
  state,
  pack,
  fuseLit,
  onSubmit,
  locked = false,
  band,
}: PlayAreaProps) {
  const strings = useStrings();

  const { round, phase } = state;
  // Versus: after a CHECK the tiles stay frozen until the round's result arrives.
  const live = phase === "playing" && !locked;
  const { placed, complete, tileRefs, checkRef, place, takeBack, check } =
    useSentenceTiles(round, live, onSubmit);
  const { outcome } = state;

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
          live={live}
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
        {/* Only versus passes a band, null while there is none. */}
        {band === undefined ? (
          <FeedbackBand state={state} pack={pack} cover />
        ) : (
          <VersusBand state={state} pack={pack} band={band} cover />
        )}
      </div>
    </>
  );
}
