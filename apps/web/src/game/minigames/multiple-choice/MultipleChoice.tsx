import {
  buildChoiceRound,
  startChoiceDraw,
  startChoicePracticeDraw,
} from "@fluency-arcade/core/game/minigames/multiple-choice/multipleChoiceRounds";
import { HAS_CONTENT } from "@fluency-arcade/core/game/minigames/shared/content";
import { practiceWords } from "@fluency-arcade/core/game/minigames/word-strike/wordStrikeRounds";
import { askableWords } from "@fluency-arcade/core/packs/index";
import { useTranslations } from "next-intl";

import { HowToStep, StageProgressVisual } from "@/components/HowToParts";
import { wordBreakStyle } from "@/components/LangSpan";

import type { ShowcaseProps, StripMinigame } from "../../types";
import { ChoiceControls } from "../shared/ChoiceControls";

import tm from "@/components/title.module.css";

/** The pack's first word, asked to the target language, with its options in the pack's order. */
const sampleOf = (pack: ShowcaseProps["pack"]) =>
  buildChoiceRound(pack, askableWords(pack)[0], "toTarget", false);

function MultipleChoicePreview({ pack }: ShowcaseProps) {
  const round = sampleOf(pack);
  const { prompt } = round;

  return (
    <span className={tm.preview}>
      <span
        className={tm.pvPrompt}
        lang={prompt.lang}
        dir={prompt.dir}
        style={wordBreakStyle(prompt)}
      >
        {prompt.text}
      </span>
      <span className={`${tm.pvChips} ${tm.pvChipsFour}`}>
        {(round.options ?? []).map((o) => (
          <span
            key={o}
            lang={round.answerLang.code}
            dir={round.answerLang.dir}
            className={`${tm.pvChip} ${o === round.reveal.text ? tm.pvChipOn : ""}`}
          >
            {o}
          </span>
        ))}
      </span>
    </span>
  );
}

function MultipleChoiceHowTo({ pack }: ShowcaseProps) {
  const t = useTranslations();

  const round = sampleOf(pack);
  const { prompt } = round;

  return (
    <>
      <HowToStep
        n={1}
        text={t("minigameInfo.multiple-choice.steps.0")}
        visual={
          <span className={tm.stepPrompt} lang={prompt.lang} dir={prompt.dir}>
            {prompt.text}
          </span>
        }
      />
      <HowToStep
        n={2}
        text={t("minigameInfo.multiple-choice.steps.1")}
        visual={
          <span className={tm.stepChipsFour}>
            {(round.options ?? []).map((o) => (
              <span
                key={o}
                lang={round.answerLang.code}
                dir={round.answerLang.dir}
                className={`${tm.stepChip} ${o === round.reveal.text ? tm.stepChipOn : ""}`}
              >
                {o}
              </span>
            ))}
          </span>
        }
      />
      <HowToStep
        n={3}
        text={t("minigameInfo.multiple-choice.steps.2")}
        visual={<StageProgressVisual />}
      />
    </>
  );
}

export const multipleChoice: StripMinigame = {
  id: "multiple-choice",
  // Each round picks its own direction, so there is no switch.
  usesDirection: false,
  usesDifficulty: true,
  hasContent: HAS_CONTENT["multiple-choice"],
  sampleRound: (pack) => sampleOf(pack),
  startDraw: startChoiceDraw,
  practiceItems: (pack, missedItemIds) =>
    practiceWords(pack, missedItemIds).map((w) => w.id),
  startPracticeDraw: (pack, _opts, itemIds) =>
    startChoicePracticeDraw(pack, itemIds),
  Controls: ChoiceControls,
  Preview: MultipleChoicePreview,
  HowTo: MultipleChoiceHowTo,
};
