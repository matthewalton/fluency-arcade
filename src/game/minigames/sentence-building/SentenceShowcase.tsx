import { HowToStep, StageProgressVisual } from "@/components/HowToParts";
import { wordBreakStyle } from "@/components/LangSpan";
import { useStrings } from "@/i18n/StringsProvider";

import type { Round, ShowcaseProps } from "../../types";
import { sampleSentenceRound } from "./sentenceBuildingRounds";

import t from "@/components/title.module.css";

/** The sample's words as tiles, the first lit as the one to place. */
function SampleTiles({
  round,
  row,
  tile,
  lit,
}: {
  round: Round;
  row: string;
  tile: string;
  lit: string;
}) {
  return (
    <span
      className={row}
      lang={round.answerLang.code}
      dir={round.answerLang.dir}
    >
      {round.options?.map((word, i) => (
        <span key={i} className={`${tile} ${i === 0 ? lit : ""}`}>
          {word}
        </span>
      ))}
    </span>
  );
}

export function SentenceBuildingPreview({ pack }: ShowcaseProps) {
  const round = sampleSentenceRound(pack);
  const { prompt } = round;

  return (
    <span className={t.preview}>
      <span
        className={`${t.pvPrompt} ${t.pvSentence}`}
        lang={prompt.lang}
        dir={prompt.dir}
        style={wordBreakStyle(prompt)}
      >
        {prompt.text}
      </span>
      <SampleTiles
        round={round}
        row={t.pvTiles}
        tile={t.pvChip}
        lit={t.pvChipOn}
      />
    </span>
  );
}

export function SentenceBuildingHowTo({ pack }: ShowcaseProps) {
  const strings = useStrings();

  const round = sampleSentenceRound(pack);
  const { prompt } = round;
  const steps = strings.minigameInfo["sentence-building"].steps;

  return (
    <>
      <HowToStep
        n={1}
        text={steps[0]}
        visual={
          <span
            className={`${t.stepPrompt} ${t.stepSentence}`}
            lang={prompt.lang}
            dir={prompt.dir}
          >
            {prompt.text}
          </span>
        }
      />
      <HowToStep
        n={2}
        text={steps[1]}
        visual={
          <SampleTiles
            round={round}
            row={t.stepTiles}
            tile={t.stepChip}
            lit={t.stepChipOn}
          />
        }
      />
      <HowToStep n={3} text={steps[2]} visual={<StageProgressVisual />} />
    </>
  );
}
