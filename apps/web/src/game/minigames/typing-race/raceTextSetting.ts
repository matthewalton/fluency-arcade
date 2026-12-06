import { RACE_TEXTS, SETTING_KEYS } from "@fluency-arcade/core/config/game";
import type { RaceText } from "@fluency-arcade/core/game/minigames/typing-race/raceText";

import { storedSetting } from "@/lib/storedSetting";

/** WORDS or SENTENCES, remembered in this browser like the other settings (ADR 0011); WORDS on a first visit. */
export const raceTextSetting = storedSetting<RaceText>(
  SETTING_KEYS.raceText,
  RACE_TEXTS,
  "words",
);
