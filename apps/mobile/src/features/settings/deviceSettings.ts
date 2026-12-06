import { SETTING_KEYS } from "@fluency-arcade/core/config/game";
import AsyncStorage from "@react-native-async-storage/async-storage";

import { parseSettings, type StoredSettings } from "./storedSettings";

/** Where the device keeps each setting; the difficulty's key is the web app's. */
const KEYS = {
  packId: "word-duel:pack",
  difficulty: SETTING_KEYS.difficulty,
} as const satisfies Record<keyof StoredSettings, string>;

/** The remembered settings, read once as the app opens. */
export async function readSettings(): Promise<StoredSettings> {
  try {
    const [packId, difficulty] = await Promise.all([
      AsyncStorage.getItem(KEYS.packId),
      AsyncStorage.getItem(KEYS.difficulty),
    ]);

    return parseSettings(packId, difficulty);
  } catch {
    // Storage can't be read: the app opens as on a first launch.
    return parseSettings(null, null);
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
