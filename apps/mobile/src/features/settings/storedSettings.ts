import {
  DEFAULT_DIFFICULTY,
  DIFFICULTIES,
  RACE_TEXTS,
} from "@fluency-arcade/core/config/game";
import type { RaceText } from "@fluency-arcade/core/game/minigames/typing-race/raceText";
import type { Difficulty, Direction } from "@fluency-arcade/core/game/types";
import { listPacks } from "@fluency-arcade/core/packs/index";

/** Word Strike's directions, in switch order: base → target is a first launch's. */
const DIRECTIONS = [
  "toTarget",
  "toBase",
] as const satisfies readonly Direction[];

/** What the device remembers for a guest: the language and the game settings, nothing else. */
export interface StoredSettings {
  /** The chosen language pack; null until one is chosen, which shows the language step. */
  packId: string | null;
  difficulty: Difficulty;
  /** Word Strike's direction. */
  direction: Direction;
  /** Typing race's text: WORDS or SENTENCES. */
  raceText: RaceText;
}

/**
 * The settings as stored, each value checked: a pack that is unknown or can
 * no longer be chosen asks for the language again, and any other unknown
 * value is a first launch's (Normal, base → target, WORDS). `null` is a
 * value never stored.
 */
export function parseSettings(
  stored: Record<keyof StoredSettings, string | null>,
): StoredSettings {
  return {
    packId: listPacks().find((pack) => pack.id === stored.packId)?.id ?? null,
    difficulty:
      DIFFICULTIES.find((d) => d === stored.difficulty) ?? DEFAULT_DIFFICULTY,
    direction: DIRECTIONS.find((d) => d === stored.direction) ?? "toTarget",
    raceText: RACE_TEXTS.find((text) => text === stored.raceText) ?? "words",
  };
}
