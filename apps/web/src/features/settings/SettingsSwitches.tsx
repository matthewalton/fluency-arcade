"use client";

import { DIFFICULTIES, RACE_TEXTS } from "@fluency-arcade/core/config/game";
import type { RaceText } from "@fluency-arcade/core/game/minigames/typing-race/raceText";
import type { Difficulty, Direction } from "@fluency-arcade/core/game/types";
import type { PackShell } from "@fluency-arcade/core/packs/types";
import { useTranslations } from "next-intl";
import { useId } from "react";

import { playPressSound } from "@/features/sound/sound";

import { DirectionLabel } from "../../components/DirectionLabel";
import { Button } from "../../components/ui/Button";
import { ToggleGroup } from "../../components/ui/ToggleGroup";

import tm from "../../components/title.module.css";

/**
 * The three-way difficulty switch (board DifficultyRow), each option with its
 * signal bars. Its colours come from the `tm.settings` block around it.
 */
export function DifficultySwitch({
  value,
  onChange,
}: {
  value: Difficulty;
  onChange: (d: Difficulty) => void;
}) {
  const t = useTranslations();

  return (
    <ToggleGroup
      label={t("difficulty.label")}
      options={DIFFICULTIES}
      value={value}
      onValueChange={onChange}
      className={tm.difficultySwitch}
      optionClassName={(d) => `${tm.difficultyOption} ${tm[`difficulty_${d}`]}`}
      renderOption={(d, level) => (
        <>
          <span className={tm.difficultyBars} aria-hidden="true">
            {DIFFICULTIES.map((b, n) => (
              <span
                key={b}
                className={`${tm.difficultyBar} ${n <= level ? tm.difficultyBarOn : ""}`}
              />
            ))}
          </span>
          {t(`difficulty.names.${d}`)}
        </>
      )}
    />
  );
}

/**
 * The direction switch (board ToggleOutline): on means reversed, target →
 * base, and the label reads the way rounds are asked now. Its colours come
 * from the `tm.settings` block around it.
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
  const t = useTranslations();

  const labelId = useId();
  const { base, target } = pack.meta;
  const [from, to] = value === "toTarget" ? [base, target] : [target, base];

  return (
    <Button
      role="switch"
      aria-checked={value === "toBase"}
      aria-label={t("directionSwitch")}
      aria-describedby={labelId}
      className={tm.directionSwitch}
      silent
      onClick={() => {
        onChange(value === "toTarget" ? "toBase" : "toTarget");
        playPressSound("toggle");
      }}
    >
      <span id={labelId} className={tm.directionLabel}>
        <DirectionLabel from={from} to={to} />
      </span>
      <span className={tm.switchTrack} aria-hidden="true">
        <span className={tm.switchKnob} />
      </span>
    </Button>
  );
}

/** Typing race's WORDS / SENTENCES switch, for a versus room. Its colours come from the `tm.settings` block around it. */
export function RaceTextSwitch({
  value,
  onChange,
}: {
  value: RaceText;
  onChange: (text: RaceText) => void;
}) {
  const t = useTranslations();

  return (
    <ToggleGroup
      label={t("race.textLabel")}
      options={RACE_TEXTS}
      value={value}
      onValueChange={onChange}
      optionClassName={() => `${tm.difficultyOption} ${tm.raceTextOption}`}
      renderOption={(text) => t(`race.texts.${text}`)}
    />
  );
}
