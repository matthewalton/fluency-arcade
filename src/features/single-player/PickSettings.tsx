"use client";

import { useTranslations } from "next-intl";
import type { ReactNode } from "react";

import type { Difficulty, Direction } from "@/game/types";
import type { PackShell } from "@/packs/types";

import {
  DifficultySwitch,
  DirectionSwitch,
} from "../settings/SettingsSwitches";

import tm from "../../components/title.module.css";
import g from "../versus/versusPick.module.css";

/**
 * The settings beside the Versus game grid (round 37, VsPickD): DIFFICULTY,
 * DIRECTION and the panel's action (CREATE ROOM, or DONE in the room
 * settings dialog). DIRECTION applies to Word Strike only; its slot is
 * always kept, so nothing moves when it hides.
 */
export function PickSettings({
  pack,
  difficulty,
  direction,
  showDirection,
  onDifficulty,
  onDirection,
  children,
}: {
  pack: PackShell;
  difficulty: Difficulty;
  direction: Direction;
  showDirection: boolean;
  onDifficulty: (d: Difficulty) => void;
  onDirection: (d: Direction) => void;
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
      <div className={g.action}>{children}</div>
    </div>
  );
}
