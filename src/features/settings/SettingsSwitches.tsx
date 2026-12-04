"use client";

import { useId } from "react";

import { DIFFICULTIES, RACE_TEXTS } from "@/config/game";
import { playPressSound } from "@/features/sound/sound";
import type { RaceText } from "@/game/minigames/typing-race/raceText";
import type { Difficulty, Direction } from "@/game/types";
import { strings } from "@/i18n/strings";
import type { PackShell } from "@/packs/types";

import { DirectionLabel } from "../../components/DirectionLabel";
import { Button } from "../../components/ui/Button";
import { ToggleGroup } from "../../components/ui/ToggleGroup";

import t from "../../components/title.module.css";

/**
 * The three-way difficulty switch (board DifficultyRow), each option with its
 * signal bars. Its colours come from the `t.settings` block around it.
 */
export function DifficultySwitch({
  value,
  onChange,
}: {
  value: Difficulty;
  onChange: (d: Difficulty) => void;
}) {
  return (
    <ToggleGroup
      label={strings.difficulty.label}
      options={DIFFICULTIES}
      value={value}
      onValueChange={onChange}
      className={t.difficultySwitch}
      optionClassName={(d) => `${t.difficultyOption} ${t[`difficulty_${d}`]}`}
      renderOption={(d, level) => (
        <>
          <span className={t.difficultyBars} aria-hidden="true">
            {DIFFICULTIES.map((b, n) => (
              <span
                key={b}
                className={`${t.difficultyBar} ${n <= level ? t.difficultyBarOn : ""}`}
              />
            ))}
          </span>
          {strings.difficulty.names[d]}
        </>
      )}
    />
  );
}

/**
 * The direction switch (board ToggleOutline): on means reversed, target →
 * base, and the label reads the way rounds are asked now. Its colours come
 * from the `t.settings` block around it.
 */
export function DirectionSwitch({
  pack,
  value,
  onChange,
}: {
  pack: PackShell;
  value: Direction;
  onChange: (d: Direction) => void;
}) {
  const labelId = useId();
  const { base, target } = pack.meta;
  const [from, to] = value === "toTarget" ? [base, target] : [target, base];

  return (
    <Button
      role="switch"
      aria-checked={value === "toBase"}
      aria-label={strings.directionSwitch}
      aria-describedby={labelId}
      className={t.directionSwitch}
      silent
      onClick={() => {
        onChange(value === "toTarget" ? "toBase" : "toTarget");
        playPressSound("toggle");
      }}
    >
      <span id={labelId} className={t.directionLabel}>
        <DirectionLabel from={from} to={to} />
      </span>
      <span className={t.switchTrack} aria-hidden="true">
        <span className={t.switchKnob} />
      </span>
    </Button>
  );
}

/** Typing race's WORDS / SENTENCES switch, for a versus room. Its colours come from the `t.settings` block around it. */
export function RaceTextSwitch({
  value,
  onChange,
}: {
  value: RaceText;
  onChange: (text: RaceText) => void;
}) {
  return (
    <ToggleGroup
      label={strings.race.textLabel}
      options={RACE_TEXTS}
      value={value}
      onValueChange={onChange}
      optionClassName={() => `${t.difficultyOption} ${t.raceTextOption}`}
      renderOption={(text) => strings.race.texts[text]}
    />
  );
}
