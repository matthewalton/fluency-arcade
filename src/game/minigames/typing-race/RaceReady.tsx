"use client";

import { ToggleGroup } from "@/components/ui/ToggleGroup";
import { RACE_TEXTS } from "@/config/game";
import { ReadyStart } from "@/features/duel/ReadyStart";
import { strings } from "@/i18n/strings";

import type { RaceText } from "./raceText";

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
  return (
    <div className={r.ready}>
      <ToggleGroup
        label={strings.race.textLabel}
        options={RACE_TEXTS}
        value={text}
        onValueChange={onText}
        className={r.textSwitch}
        renderOption={(option) => strings.race.texts[option]}
      />
      <ReadyStart onStart={onStart} />
    </div>
  );
}
