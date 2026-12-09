import type { GauntletMode } from "@fluency-arcade/core/features/gauntlet/gauntlet";
import type { RaceText } from "@fluency-arcade/core/game/minigames/typing-race/raceText";
import type { Difficulty, Direction } from "@fluency-arcade/core/game/types";
import { createContext, type ReactNode, use, useState } from "react";

import { readSettings, saveSetting } from "./deviceSettings";
import type { StoredSettings } from "./storedSettings";

interface Settings extends StoredSettings {
  choosePack: (packId: string) => void;
  setDifficulty: (difficulty: Difficulty) => void;
  setDirection: (direction: Direction) => void;
  setRaceText: (raceText: RaceText) => void;
  setGauntletMode: (mode: GauntletMode) => void;
  setSoundOn: (on: boolean) => void;
}

const SettingsContext = createContext<Settings | null>(null);

/** Read once as the app opens; the provider suspends until it has arrived. */
const stored = readSettings();

/** The player's settings for every screen, remembered on the device as they change. */
export function SettingsProvider({ children }: { children: ReactNode }) {
  const [settings, setSettings] = useState(use(stored));

  /** Changes one setting on every screen, and remembers it. */
  const set = <K extends keyof StoredSettings>(
    setting: K,
    value: NonNullable<StoredSettings[K]>,
  ) => {
    setSettings((s) => ({ ...s, [setting]: value }));
    void saveSetting(setting, value);
  };

  return (
    <SettingsContext
      value={{
        ...settings,
        choosePack: (packId) => set("packId", packId),
        setDifficulty: (difficulty) => set("difficulty", difficulty),
        setDirection: (direction) => set("direction", direction),
        setRaceText: (raceText) => set("raceText", raceText),
        setGauntletMode: (mode) => set("gauntletMode", mode),
        setSoundOn: (on) => set("sound", on ? "on" : "off"),
      }}
    >
      {children}
    </SettingsContext>
  );
}

export function useSettings(): Settings {
  const settings = use(SettingsContext);

  if (!settings) {
    throw new Error("useSettings needs a SettingsProvider above it");
  }

  return settings;
}
