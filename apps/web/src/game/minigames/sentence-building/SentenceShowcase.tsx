import { sampleSentenceRound } from "@fluency-arcade/core/game/minigames/sentence-building/sentenceBuildingRounds";
import type { Round } from "@fluency-arcade/core/game/types";
import { useTranslations } from "next-intl";

import { HowToStep, StageProgressVisual } from "@/components/HowToParts";
import { wordBreakStyle } from "@/components/LangSpan";

import type { ShowcaseProps } from "../../types";

import tm from "@/components/title.module.css";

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
    <span className={tm.preview}>
      <span
        className={`${tm.pvPrompt} ${tm.pvSentence}`}
        lang={prompt.lang}
        dir={prompt.dir}
        style={wordBreakStyle(prompt)}
      >
        {prompt.text}
      </span>
      <SampleTiles
        round={round}
        row={tm.pvTiles}
        tile={tm.pvChip}
        lit={tm.pvChipOn}
      />
    </span>
  );
}

export function SentenceBuildingHowTo({ pack }: ShowcaseProps) {
  const t = useTranslations();

  const round = sampleSentenceRound(pack);
  const { prompt } = round;

  return (
    <>
      <HowToStep
        n={1}
        text={t("minigameInfo.sentence-building.steps.0")}
        visual={
          <span
            className={`${tm.stepPrompt} ${tm.stepSentence}`}
            lang={prompt.lang}
            dir={prompt.dir}
          >
            {prompt.text}
          </span>
        }
      />
      <HowToStep
        n={2}
        text={t("minigameInfo.sentence-building.steps.1")}
        visual={
          <SampleTiles
            round={round}
            row={tm.stepTiles}
            tile={tm.stepChip}
            lit={tm.stepChipOn}
          />
        }
      />
      <HowToStep
        n={3}
        text={t("minigameInfo.sentence-building.steps.2")}
        visual={<StageProgressVisual />}
      />
    </>
  );
}
