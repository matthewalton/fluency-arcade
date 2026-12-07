import { SETTING_KEYS } from "@fluency-arcade/core/config/game";
import AsyncStorage from "@react-native-async-storage/async-storage";

import { parseSettings, type StoredSettings } from "./storedSettings";

/** Where the device keeps each setting; the game settings' keys are the web app's. */
const KEYS = {
  packId: "word-duel:pack",
  difficulty: SETTING_KEYS.difficulty,
  direction: SETTING_KEYS.direction,
  raceText: SETTING_KEYS.raceText,
  gauntletMode: SETTING_KEYS.gauntletMode,
  sound: SETTING_KEYS.sound,
} as const satisfies Record<keyof StoredSettings, string>;

/** The remembered settings, read once as the app opens. */
export async function readSettings(): Promise<StoredSettings> {
  try {
    const [packId, difficulty, direction, raceText, gauntletMode, sound] =
      await Promise.all([
        AsyncStorage.getItem(KEYS.packId),
        AsyncStorage.getItem(KEYS.difficulty),
        AsyncStorage.getItem(KEYS.direction),
        AsyncStorage.getItem(KEYS.raceText),
        AsyncStorage.getItem(KEYS.gauntletMode),
        AsyncStorage.getItem(KEYS.sound),
      ]);

    return parseSettings({
      packId,
      difficulty,
      direction,
      raceText,
      gauntletMode,
      sound,
    });
  } catch {
    // Storage can't be read: the app opens as on a first launch.
    return parseSettings({
      packId: null,
      difficulty: null,
      direction: null,
      raceText: null,
      gauntletMode: null,
      sound: null,
    });
  }
}

/** Remembers one setting on the device. */
export async function saveSetting(
  setting: keyof StoredSettings,
  value: string,
): Promise<void> {
  try {
    await AsyncStorage.setItem(KEYS[setting], value);
  } catch {
    // Storage is full or blocked: the setting lasts until the app closes.
  }
}
