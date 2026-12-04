"use client";

import { ToggleGroup } from "@/components/ui/ToggleGroup";
import { ReadyStart } from "@/features/duel/ReadyStart";
import { useStrings } from "@/i18n/StringsProvider";

import { RACE_TEXTS, type RaceText } from "./raceText";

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
  const strings = useStrings();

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
