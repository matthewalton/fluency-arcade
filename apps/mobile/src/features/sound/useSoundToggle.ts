import { useSettings } from "@/features/settings/SettingsProvider";

import { playSound } from "./sound";

/**
 * The sound setting (ADR 0016) and its switch, shared by the sound button
 * and the account menu's SOUND row. Switching plays no click of its own:
 * turning sound on beeps, so the player hears it works.
 */
export function useSoundToggle() {
  const { sound, setSoundOn } = useSettings();
  const on = sound === "on";

  const toggle = () => {
    setSoundOn(!on);

    if (!on) {
      playSound("count");
    }
  };

  return { on, toggle };
}
