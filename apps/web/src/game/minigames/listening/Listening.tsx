import {
  sampleListeningRound,
  startListeningDraw,
} from "@fluency-arcade/core/game/minigames/listening/listeningRounds";
import { HAS_CONTENT } from "@fluency-arcade/core/game/minigames/shared/content";
import { useTranslations } from "next-intl";

import { HowToStep, StageProgressVisual } from "@/components/HowToParts";

import { ListenIcon } from "../../../components/icons/ListenIcon";
import type { Minigame, ShowcaseProps } from "../../types";
import { ListeningPlayArea } from "./ListeningPlayArea";

import tm from "@/components/title.module.css";

import styles from "./listening.module.css";

function Meanings({
  pack,
  chips,
  chip,
  chipOn,
}: ShowcaseProps & { chips: string; chip: string; chipOn: string }) {
  const round = sampleListeningRound(pack);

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
    <span className={tm.preview}>
      <span className={styles.pvSpeaker}>
        <ListenIcon saying className={styles.pvSpeakerIcon} />
      </span>
      <Meanings
        {...props}
        chips={`${tm.pvChips} ${tm.pvChipsFour}`}
        chip={tm.pvChip}
        chipOn={tm.pvChipOn}
      />
    </span>
  );
}

function ListeningHowTo(props: ShowcaseProps) {
  const t = useTranslations();

  return (
    <>
      <HowToStep
        n={1}
        text={t("minigameInfo.listening.steps.0")}
        visual={<ListenIcon saying className={styles.stepSpeaker} />}
      />
      <HowToStep
        n={2}
        text={t("minigameInfo.listening.steps.1")}
        visual={
          <Meanings
            {...props}
            chips={tm.stepChipsFour}
            chip={tm.stepChip}
            chipOn={tm.stepChipOn}
          />
        }
      />
      <HowToStep
        n={3}
        text={t("minigameInfo.listening.steps.2")}
        visual={<StageProgressVisual />}
      />
    </>
  );
}

export const listening: Minigame = {
  id: "listening",
  // Always hear the target word and pick its meaning.
  usesDirection: false,
  usesDifficulty: true,
  hasContent: HAS_CONTENT.listening,
  sampleRound: (pack) => sampleListeningRound(pack),
  startDraw: startListeningDraw,
  PlayArea: ListeningPlayArea,
  Preview: ListeningPreview,
  HowTo: ListeningHowTo,
};
