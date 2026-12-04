"use client";

import {
  HowToStep,
  PreviewFuse,
  StageProgressVisual,
} from "@/components/HowToParts";
import { wordBreakStyle } from "@/components/LangSpan";
import { fill } from "@/i18n/fill";
import { useStrings } from "@/i18n/StringsProvider";
import { askableWords } from "@/packs";
import type { LanguagePack } from "@/packs/types";

import {
  type LangText,
  langText,
  type MinigameOptions,
  type ShowcaseProps,
  type StripMinigame,
} from "../../types";
import { HAS_CONTENT } from "../shared/content";
import { WordStrikeControls } from "./WordStrikeControls";
import {
  buildRound,
  practiceWords,
  startDraw,
  startPracticeDraw,
} from "./wordStrikeRounds";

import t from "@/components/title.module.css";

/** The pack's first word as prompt and typed answer, in the chosen direction. */
function sample(
  pack: LanguagePack,
  opts: MinigameOptions,
): { prompt: LangText; answer: LangText; answerName: string } {
  const word = askableWords(pack)[0];
  const { target, base } = pack.meta;

  return opts.direction === "toTarget"
    ? {
        prompt: langText(base, word.base[0]),
        answer: langText(target, word.target),
        answerName: target.name,
      }
    : {
        prompt: langText(target, word.target),
        answer: langText(base, word.base[0]),
        answerName: base.name,
      };
}

function WordStrikePreview({ pack, opts }: ShowcaseProps) {
  const { prompt, answer } = sample(pack, opts);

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
      <span className={t.pvInput}>
        <span lang={answer.lang} dir={answer.dir}>
          {answer.text}
        </span>
        <span className={t.pvCaret} />
      </span>
      <PreviewFuse lit={9} />
    </span>
  );
}

function WordStrikeHowTo({ pack, opts }: ShowcaseProps) {
  const strings = useStrings();

  const { prompt, answer, answerName } = sample(pack, opts);
  const steps = strings.minigameInfo["word-strike"].steps;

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
        text={fill(steps[1], { language: answerName })}
        visual={
          <>
            <span className={t.stepInput} lang={answer.lang} dir={answer.dir}>
              {answer.text}
            </span>
            <span className={t.stepKey}>ENTER</span>
          </>
        }
      />
      <HowToStep n={3} text={steps[2]} visual={<StageProgressVisual />} />
    </>
  );
}

export const wordStrike: StripMinigame = {
  id: "word-strike",
  usesDirection: true,
  usesDifficulty: true,
  typesAnswers: true,
  hasContent: HAS_CONTENT["word-strike"],
  sampleRound: (pack, opts) => buildRound(pack, opts, askableWords(pack)[0]),
  startDraw,
  practiceItems: (pack, missedItemIds) =>
    practiceWords(pack, missedItemIds).map((w) => w.id),
  startPracticeDraw,
  Controls: WordStrikeControls,
  Preview: WordStrikePreview,
  HowTo: WordStrikeHowTo,
};
