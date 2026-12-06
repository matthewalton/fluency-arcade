import {
  DEFAULT_DIFFICULTY,
  DIFFICULTIES,
} from "@fluency-arcade/core/config/game";
import type { Difficulty } from "@fluency-arcade/core/game/types";
import { listPacks } from "@fluency-arcade/core/packs/index";

/** What the device remembers for a guest: the language and the difficulty, nothing else. */
export interface StoredSettings {
  /** The chosen language pack; null until one is chosen, which shows the language step. */
  packId: string | null;
  difficulty: Difficulty;
}

/**
 * The settings as stored, each value checked: a pack that is unknown or can
 * no longer be chosen asks for the language again, and an unknown difficulty
 * is Normal. `null` is a value never stored (a first launch).
 */
export function parseSettings(
  packId: string | null,
  difficulty: string | null,
): StoredSettings {
  return {
    packId: listPacks().find((pack) => pack.id === packId)?.id ?? null,
    difficulty:
      DIFFICULTIES.find((d) => d === difficulty) ?? DEFAULT_DIFFICULTY,
  };
}
