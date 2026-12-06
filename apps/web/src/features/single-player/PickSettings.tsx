"use client";

import type { RaceText } from "@fluency-arcade/core/game/minigames/typing-race/raceText";
import type { Difficulty, Direction } from "@fluency-arcade/core/game/types";
import type { PackShell } from "@fluency-arcade/core/packs/types";
import { useTranslations } from "next-intl";
import type { ReactNode } from "react";

import {
  DifficultySwitch,
  DirectionSwitch,
  RaceTextSwitch,
} from "../settings/SettingsSwitches";

import tm from "../../components/title.module.css";
import g from "../versus/versusPick.module.css";

/**
 * The settings beside the Versus game grid (round 37, VsPickD): DIFFICULTY,
 * DIRECTION and the panel's action (CREATE ROOM, or DONE in the room
 * settings dialog). DIRECTION applies to Word Strike only, and TEXT (WORDS
 * or SENTENCES) to Typing race only; their slots are always kept, so
 * nothing moves when they hide.
 */
export function PickSettings({
  pack,
  difficulty,
  direction,
  showDirection,
  raceText,
  showRaceText,
  onDifficulty,
  onDirection,
  onRaceText,
  children,
}: {
  pack: PackShell;
  difficulty: Difficulty;
  direction: Direction;
  showDirection: boolean;
  raceText: RaceText;
  showRaceText: boolean;
  onDifficulty: (d: Difficulty) => void;
  onDirection: (d: Direction) => void;
  onRaceText: (text: RaceText) => void;
  /** The action at the foot of the panel. */
  children: ReactNode;
}) {
  const t = useTranslations();

  return (
    <div className={`${tm.settings} ${g.settings}`}>
      <span className={g.label} aria-hidden="true">
        {t("difficulty.label").toUpperCase()}
      </span>
      <div className={g.difficulty}>
        <DifficultySwitch value={difficulty} onChange={onDifficulty} />
      </div>
      <span
        className={`${g.label} ${g.directionLabel} ${showDirection ? "" : g.hidden}`}
        aria-hidden="true"
      >
        {t("versus.direction")}
      </span>
      <div className={`${g.direction} ${showDirection ? "" : g.hidden}`}>
        <DirectionSwitch pack={pack} value={direction} onChange={onDirection} />
      </div>
      <span
        className={`${g.label} ${g.textLabel} ${showRaceText ? "" : g.hidden}`}
        aria-hidden="true"
      >
        {t("versus.text")}
      </span>
      <div className={`${g.raceText} ${showRaceText ? "" : g.hidden}`}>
        <RaceTextSwitch value={raceText} onChange={onRaceText} />
      </div>
      <div className={g.action}>{children}</div>
    </div>
  );
}
