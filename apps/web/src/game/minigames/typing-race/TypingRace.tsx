import { HAS_CONTENT } from "@fluency-arcade/core/game/minigames/shared/content";
import { wordPiece } from "@fluency-arcade/core/game/minigames/typing-race/raceText";
import { askableWords } from "@fluency-arcade/core/packs/index";
import type { LanguagePack } from "@fluency-arcade/core/packs/types";
import { useTranslations } from "next-intl";

import { HowToStep } from "@/components/HowToParts";

import type { ScreenMinigame, ShowcaseProps } from "../../types";
import { RaceScreen } from "./RaceScreen";

import tm from "@/components/title.module.css";

import r from "./race.module.css";

/** The time bar's segments in the preview, the middle ones lit as it burns in from both ends. */
const PREVIEW_SEGMENTS = 20;
const PREVIEW_LIT = 14;

/** The pack's first words, the third of them being typed. */
const sampleWords = (pack: LanguagePack) =>
  askableWords(pack)
    .slice(0, 6)
    .map((w) => wordPiece(w).words.join(" "));

/** A word half typed: its first letter in ink, the caret, the rest still to type. */
function HalfTyped({ word }: { word: string }) {
  const [first = "", ...rest] = Array.from(word);

  return (
    <>
      {first}
      <span className={r.pvCaret} />
      <span className={r.todo}>{rest.join("")}</span>
    </>
  );
}

function TypingRacePreview({ pack }: ShowcaseProps) {
  const t = useTranslations();

  const { target } = pack.meta;
  const words = sampleWords(pack);
  const mid = (PREVIEW_SEGMENTS - 1) / 2;

  return (
    <span className={r.pvCard} aria-label={t("race.previewAria")} role="img">
      <span className={r.pvBar}>
        {Array.from({ length: PREVIEW_SEGMENTS }, (_, i) => (
          <span
            key={i}
            className={Math.abs(i - mid) < PREVIEW_LIT / 2 ? r.pvOn : undefined}
          />
        ))}
      </span>
      <span className={r.pvText} lang={target.code} dir={target.dir}>
        {words.map((word, i) =>
          i === 2 ? (
            <span key={i} className={`${r.pvWord} ${r.current}`}>
              <HalfTyped word={word} />
            </span>
          ) : (
            <span key={i} className={`${r.pvWord} ${i > 2 ? r.todo : ""}`}>
              {word}
            </span>
          ),
        )}
      </span>
    </span>
  );
}

function TypingRaceHowTo({ pack }: ShowcaseProps) {
  const t = useTranslations();

  const { target } = pack.meta;
  const word = sampleWords(pack).at(0) ?? "";

  return (
    <>
      <HowToStep
        n={1}
        text={t("minigameInfo.typing-race.steps.0")}
        visual={
          <span className={tm.stepPrompt} lang={target.code} dir={target.dir}>
            <HalfTyped word={word} />
          </span>
        }
      />
      <HowToStep
        n={2}
        text={t("minigameInfo.typing-race.steps.1")}
        visual={<span className={tm.stepKey}>{t("race.spaceKey")}</span>}
      />
      <HowToStep
        n={3}
        text={t("minigameInfo.typing-race.steps.2")}
        visual={
          <span className={r.stepBar} aria-hidden="true">
            <span />
            <span className={r.pvOn} />
            <span className={r.pvOn} />
            <span />
          </span>
        }
      />
    </>
  );
}

export const typingRace: ScreenMinigame = {
  id: "typing-race",
  usesDirection: false,
  usesDifficulty: true,
  typesAnswers: true,
  hasContent: HAS_CONTENT["typing-race"],
  Screen: RaceScreen,
  Preview: TypingRacePreview,
  HowTo: TypingRaceHowTo,
};
