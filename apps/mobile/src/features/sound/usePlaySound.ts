import type { SoundName } from "@fluency-arcade/core/features/sound/soundBank";

import { useSettings } from "@/features/settings/SettingsProvider";

import { playSound } from "./sound";

/** Plays a sound unless the sound button has turned sound off. */
export function usePlaySound(): (name: SoundName) => void {
  const { sound } = useSettings();

  return (name) => {
    if (sound === "on") {
      playSound(name);
    }
  };
}
