import type { Difficulty } from "@fluency-arcade/core/game/types";
import { createContext, type ReactNode, use, useState } from "react";

import { readSettings, saveSetting } from "./deviceSettings";
import type { StoredSettings } from "./storedSettings";

interface Settings extends StoredSettings {
  choosePack: (packId: string) => void;
  setDifficulty: (difficulty: Difficulty) => void;
}

const SettingsContext = createContext<Settings | null>(null);

/** Read once as the app opens; the provider suspends until it has arrived. */
const stored = readSettings();

/** The guest's settings for every screen, remembered on the device as they change. */
export function SettingsProvider({ children }: { children: ReactNode }) {
  const [settings, setSettings] = useState(use(stored));

  const choosePack = (packId: string) => {
    setSettings((s) => ({ ...s, packId }));
    void saveSetting("packId", packId);
  };

  const setDifficulty = (difficulty: Difficulty) => {
    setSettings((s) => ({ ...s, difficulty }));
    void saveSetting("difficulty", difficulty);
  };

  return (
    <SettingsContext value={{ ...settings, choosePack, setDifficulty }}>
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
