"use client";

import { RACE_TEXTS } from "@fluency-arcade/core/config/game";
import type { RaceText } from "@fluency-arcade/core/game/minigames/typing-race/raceText";
import { useTranslations } from "next-intl";

import { ToggleGroup } from "@/components/ui/ToggleGroup";
import { ReadyStart } from "@/features/duel/ReadyStart";

import r from "./race.module.css";

/** Before START (board TrReady): the WORDS / SENTENCES switch over START. */
export function RaceReady({
  text,
  onText,
  onStart,
}: {
  text: RaceText;
  onText: (text: RaceText) => void;
  onStart: () => void;
}) {
  const t = useTranslations();

  return (
    <div className={r.ready}>
      <ToggleGroup
        label={t("race.textLabel")}
        options={RACE_TEXTS}
        value={text}
        onValueChange={onText}
        className={r.textSwitch}
        renderOption={(option) => t(`race.texts.${option}`)}
      />
      <ReadyStart onStart={onStart} />
    </div>
  );
}
