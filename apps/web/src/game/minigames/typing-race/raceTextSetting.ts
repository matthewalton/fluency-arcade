import { RACE_TEXTS, SETTING_KEYS } from "@/config/game";
import { storedSetting } from "@/lib/storedSetting";

import type { RaceText } from "./raceText";

/** WORDS or SENTENCES, remembered in this browser like the other settings (ADR 0011); WORDS on a first visit. */
export const raceTextSetting = storedSetting<RaceText>(
  SETTING_KEYS.raceText,
  RACE_TEXTS,
  "words",
);
