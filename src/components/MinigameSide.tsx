import type { RefObject } from "react";

import type { Minigame } from "@/game/types";
import { strings } from "@/i18n/strings";
import type { SoloSettings } from "@/lib/soloSettings";
import type { LanguagePack, PackShell } from "@/packs/types";

import { MinigameSettings } from "./MinigameSettings";
import { Button } from "./ui/Button";

import t from "./title.module.css";

/**
 * The desktop side column: the list of minigames, the active one pressed,
 * and the active minigame's settings and how-to panel.
 */
export function MinigameSide({
  pack,
  content,
  minigames,
  activeIndex,
  settings,
  settingsOpen,
  buttons,
  onPick,
}: {
  pack: PackShell;
  content: LanguagePack | null;
  minigames: Minigame[];
  activeIndex: number;
  settings: SoloSettings;
  /** Whether the phone and tablet settings dialog is open. */
  settingsOpen: boolean;
  /** Filled with each minigame's button, so focus can follow the active card. */
  buttons: RefObject<(HTMLButtonElement | null)[]>;
  onPick: (index: number) => void;
}) {
  return (
    <div className={t.side}>
      <div className={t.minigameList}>
        {minigames.map((m, i) => (
          <Button
            key={m.id}
            ref={(el) => {
              buttons.current[i] = el;
            }}
            className={t.minigameButton}
            aria-pressed={i === activeIndex}
            onClick={() => onPick(i)}
          >
            {(strings.modes[m.id] ?? m.id).toUpperCase()}
          </Button>
        ))}
      </div>
      {/* Hidden under the dialog's copy while it is open (only on a phone or
          tablet, where the side column never shows), so a difficulty change
          plays one toggle sound, not two. */}
      {!settingsOpen && (
        <MinigameSettings
          pack={pack}
          content={content}
          minigame={minigames[activeIndex]}
          settings={settings}
          place="side"
        />
      )}
    </div>
  );
}
