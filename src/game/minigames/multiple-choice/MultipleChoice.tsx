"use client";

import { HowToStep, StageProgressVisual } from "@/components/HowToParts";
import { wordBreakStyle } from "@/components/LangSpan";
import { useStrings } from "@/i18n/StringsProvider";
import { askableWords } from "@/packs";

import type { ShowcaseProps, StripMinigame } from "../../types";
import { ChoiceControls } from "../shared/ChoiceControls";
import { HAS_CONTENT } from "../shared/content";
import { practiceWords } from "../word-strike/wordStrikeRounds";
import {
  buildChoiceRound,
  startChoiceDraw,
  startChoicePracticeDraw,
} from "./multipleChoiceRounds";

import t from "@/components/title.module.css";

/** The pack's first word, asked to the target language, with its options in the pack's order. */
const sampleOf = (pack: ShowcaseProps["pack"]) =>
  buildChoiceRound(pack, askableWords(pack)[0], "toTarget", false);

function MultipleChoicePreview({ pack }: ShowcaseProps) {
  const round = sampleOf(pack);
  const { prompt } = round;

  return (
    <span className={t.preview}>
      <span
        className={t.pvPrompt}
        lang={prompt.lang}
        dir={prompt.dir}
        style={wordBreakStyle(prompt)}
      >
        {prompt.text}
      </span>
      <span className={`${t.pvChips} ${t.pvChipsFour}`}>
        {(round.options ?? []).map((o) => (
          <span
            key={o}
            lang={round.answerLang.code}
            dir={round.answerLang.dir}
            className={`${t.pvChip} ${o === round.reveal.text ? t.pvChipOn : ""}`}
          >
            {o}
          </span>
        ))}
      </span>
    </span>
  );
}

function MultipleChoiceHowTo({ pack }: ShowcaseProps) {
  const strings = useStrings();

  const round = sampleOf(pack);
  const { prompt } = round;
  const steps = strings.minigameInfo["multiple-choice"].steps;

  return (
    <>
      <HowToStep
        n={1}
        text={steps[0]}
        visual={
          <span className={t.stepPrompt} lang={prompt.lang} dir={prompt.dir}>
            {prompt.text}
          </span>
        }
      />
      <HowToStep
        n={2}
        text={steps[1]}
        visual={
          <span className={t.stepChipsFour}>
            {(round.options ?? []).map((o) => (
              <span
                key={o}
                lang={round.answerLang.code}
                dir={round.answerLang.dir}
                className={`${t.stepChip} ${o === round.reveal.text ? t.stepChipOn : ""}`}
              >
                {o}
              </span>
            ))}
          </span>
        }
      />
      <HowToStep n={3} text={steps[2]} visual={<StageProgressVisual />} />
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
