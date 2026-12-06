import {
  DEFAULT_DIFFICULTY,
  DIFFICULTIES,
  GAUNTLET_MODES,
  SETTING_KEYS,
} from "@fluency-arcade/core/config/game";
import type { GauntletMode } from "@fluency-arcade/core/features/gauntlet/gauntlet";
import type { Difficulty, Direction } from "@fluency-arcade/core/game/types";

import { storedSetting } from "../../lib/storedSetting";

const DIRECTIONS = [
  "toTarget",
  "toBase",
] as const satisfies readonly Direction[];

/**
 * The difficulty and direction last picked on the minigame cards, kept in
 * this browser (ADR 0011), so the Single player area and a new versus room
 * use them, and the Gauntlet mode last picked. A first visit gets Normal,
 * base → target, and a NORMAL Gauntlet.
 */
const difficultySetting = storedSetting<Difficulty>(
  SETTING_KEYS.difficulty,
  DIFFICULTIES,
  DEFAULT_DIFFICULTY,
);
const directionSetting = storedSetting<Direction>(
  SETTING_KEYS.direction,
  DIRECTIONS,
  "toTarget",
);
const gauntletModeSetting = storedSetting<GauntletMode>(
  SETTING_KEYS.gauntletMode,
  GAUNTLET_MODES,
  GAUNTLET_MODES[0],
);

export interface SoloSettings {
  difficulty: Difficulty;
  direction: Direction;
  setDifficulty: (d: Difficulty) => void;
  setDirection: (d: Direction) => void;
  gauntletMode: GauntletMode;
  setGauntletMode: (m: GauntletMode) => void;
}

export function useSoloSettings(): SoloSettings {
  return {
    difficulty: difficultySetting.useValue(),
    direction: directionSetting.useValue(),
    setDifficulty: difficultySetting.set,
    setDirection: directionSetting.set,
    gauntletMode: gauntletModeSetting.useValue(),
    setGauntletMode: gauntletModeSetting.set,
  };
}
