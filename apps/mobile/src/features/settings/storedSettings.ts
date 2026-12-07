import {
  DEFAULT_DIFFICULTY,
  DEFAULT_DIRECTION,
  DIFFICULTIES,
  DIRECTIONS,
  RACE_TEXTS,
} from "@fluency-arcade/core/config/game";
import type { RaceText } from "@fluency-arcade/core/game/minigames/typing-race/raceText";
import type { Difficulty, Direction } from "@fluency-arcade/core/game/types";
import { listPacks } from "@fluency-arcade/core/packs/index";

/** What the device remembers for a guest: the language, the game settings and sound, nothing else. */
export interface StoredSettings {
  /** The chosen language pack; null until one is chosen, which shows the language step. */
  packId: string | null;
  difficulty: Difficulty;
  /** Word Strike's direction. */
  direction: Direction;
  /** Typing race's text: WORDS or SENTENCES. */
  raceText: RaceText;
  /** The sound button: whether sound effects and UI sounds play (ADR 0016). */
  sound: "on" | "off";
}

/**
 * The settings as stored, each value checked: a pack that is unknown or can
 * no longer be chosen asks for the language again, and any other unknown
 * value is a first launch's (Normal, base → target, WORDS, sound on). `null` is a
 * value never stored.
 */
export function parseSettings(
  stored: Record<keyof StoredSettings, string | null>,
): StoredSettings {
  return {
    packId: listPacks().find((pack) => pack.id === stored.packId)?.id ?? null,
    difficulty:
      DIFFICULTIES.find((d) => d === stored.difficulty) ?? DEFAULT_DIFFICULTY,
    direction:
      DIRECTIONS.find((d) => d === stored.direction) ?? DEFAULT_DIRECTION,
    raceText: RACE_TEXTS.find((text) => text === stored.raceText) ?? "words",
    // On unless the player turned it off.
    sound: stored.sound === "off" ? "off" : "on",
  };
}
