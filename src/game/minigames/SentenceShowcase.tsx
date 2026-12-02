import { HowToStep, StageProgressVisual } from "@/components/HowToParts";
import { wordBreakStyle } from "@/components/LangSpan";
import t from "@/components/title.module.css";
import { strings } from "@/i18n/strings";
import type { ShowcaseProps } from "../types";
import { sampleSentenceRound } from "./sentenceBuildingRounds";

export function SentenceBuildingPreview({ pack }: ShowcaseProps) {
  const round = sampleSentenceRound(pack);
  const { prompt } = round;
  const tiles = round.options ?? [];
  const { code, dir } = round.answerLang;
  return (
    <span className={t.preview}>
      <span className={`${t.pvPrompt} ${t.pvSentence}`} lang={prompt.lang} dir={prompt.dir} style={wordBreakStyle(prompt)}>
        {prompt.text}
      </span>
      <span className={t.pvTiles} lang={code} dir={dir}>
        {tiles.map((tile, i) => (
          <span key={i} className={`${t.pvChip} ${i === 0 ? t.pvChipOn : ""}`}>
            {tile}
          </span>
        ))}
      </span>
    </span>
  );
}

export function SentenceBuildingHowTo({ pack }: ShowcaseProps) {
  const round = sampleSentenceRound(pack);
  const { prompt } = round;
  const tiles = round.options ?? [];
  const { code, dir } = round.answerLang;
  const steps = strings.minigameInfo["sentence-building"].steps;
  return (
    <>
      <HowToStep
        n={1}
        text={steps[0]}
        visual={
          <span className={`${t.stepPrompt} ${t.stepSentence}`} lang={prompt.lang} dir={prompt.dir}>
            {prompt.text}
          </span>
        }
      />
      <HowToStep
        n={2}
        text={steps[1]}
        visual={
          <span className={t.stepTiles} lang={code} dir={dir}>
            {tiles.map((tile, i) => (
              <span key={i} className={`${t.stepChip} ${i === 0 ? t.stepChipOn : ""}`}>
                {tile}
              </span>
            ))}
          </span>
        }
      />
      <HowToStep n={3} text={steps[2]} visual={<StageProgressVisual />} />
    </>
  );
}
