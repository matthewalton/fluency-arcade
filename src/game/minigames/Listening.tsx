"use client";

import { HowToStep, StageProgressVisual } from "@/components/HowToParts";
import { strings } from "@/i18n/strings";
import { askableWords } from "@/packs";

import type { Minigame, ShowcaseProps } from "../types";
import { HAS_CONTENT } from "./content";
import { ListenIcon } from "./ListenIcon";
import { ListeningPlayArea } from "./ListeningPlayArea";
import { buildListeningRound, startListeningDraw } from "./listeningRounds";

import t from "@/components/title.module.css";

import styles from "./listening.module.css";

/** The pack's first word, with its meanings in the pack's order. */
const sampleOf = (pack: ShowcaseProps["pack"]) =>
  buildListeningRound(pack, askableWords(pack)[0], false);

function Meanings({
  pack,
  chips,
  chip,
  chipOn,
}: ShowcaseProps & { chips: string; chip: string; chipOn: string }) {
  const round = sampleOf(pack);

  return (
    <span className={chips}>
      {(round.options ?? []).map((o) => (
        <span
          key={o}
          lang={round.answerLang.code}
          dir={round.answerLang.dir}
          className={`${chip} ${o === round.reveal.text ? chipOn : ""}`}
        >
          {o}
        </span>
      ))}
    </span>
  );
}

function ListeningPreview(props: ShowcaseProps) {
  return (
    <span className={t.preview}>
      <span className={styles.pvSpeaker}>
        <ListenIcon saying className={styles.pvSpeakerIcon} />
      </span>
      <Meanings
        {...props}
        chips={`${t.pvChips} ${t.pvChipsFour}`}
        chip={t.pvChip}
        chipOn={t.pvChipOn}
      />
    </span>
  );
}

function ListeningHowTo(props: ShowcaseProps) {
  const steps = strings.minigameInfo.listening.steps;

  return (
    <>
      <HowToStep
        n={1}
        text={steps[0]}
        visual={<ListenIcon saying className={styles.stepSpeaker} />}
      />
      <HowToStep
        n={2}
        text={steps[1]}
        visual={
          <Meanings
            {...props}
            chips={t.stepChipsFour}
            chip={t.stepChip}
            chipOn={t.stepChipOn}
          />
        }
      />
      <HowToStep n={3} text={steps[2]} visual={<StageProgressVisual />} />
    </>
  );
}

export const listening: Minigame = {
  id: "listening",
  // Always hear the target word and pick its meaning.
  usesDirection: false,
  usesDifficulty: true,
  hasContent: HAS_CONTENT.listening,
  sampleRound: (pack) => sampleOf(pack),
  startDraw: startListeningDraw,
  PlayArea: ListeningPlayArea,
  Preview: ListeningPreview,
  HowTo: ListeningHowTo,
};
