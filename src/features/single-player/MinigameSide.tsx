import type { RefObject } from "react";

import type { SoloSettings } from "@/features/single-player/soloSettings";
import { useStrings } from "@/i18n/StringsProvider";
import type { LanguagePack, PackShell } from "@/packs/types";

import { Button } from "../../components/ui/Button";
import { GauntletSettings } from "../gauntlet/GauntletSettings";
import { MinigameSettings } from "./MinigameSettings";
import { cardName, GAUNTLET_ID, type SoloCard } from "./soloCards";

import t from "../../components/title.module.css";

/**
 * The desktop side column: the list of cards (Gauntlet in the player's teal,
 * then the minigames), the active one pressed, and the active card's
 * settings and how-to panel.
 */
export function MinigameSide({
  pack,
  content,
  cards,
  activeIndex,
  settings,
  settingsOpen,
  buttons,
  onPick,
}: {
  pack: PackShell;
  content: LanguagePack | null;
  cards: SoloCard[];
  activeIndex: number;
  settings: SoloSettings;
  /** Whether the phone and tablet settings dialog is open. */
  settingsOpen: boolean;
  /** Filled with each minigame's button, so focus can follow the active card. */
  buttons: RefObject<(HTMLButtonElement | null)[]>;
  onPick: (index: number) => void;
}) {
  const strings = useStrings();

  const active = cards[activeIndex];

  return (
    <div className={t.side}>
      <div className={t.minigameList}>
        {cards.map((m, i) => (
          <Button
            key={m.id}
            ref={(el) => {
              buttons.current[i] = el;
            }}
            className={`${t.minigameButton} ${m.id === GAUNTLET_ID ? t.gauntletButton : ""}`}
            aria-pressed={i === activeIndex}
            onClick={() => onPick(i)}
          >
            {cardName(m, strings).toUpperCase()}
          </Button>
        ))}
      </div>
      {/* Hidden under the dialog's copy while it is open (only on a phone or
          tablet, where the side column never shows), so a difficulty change
          plays one toggle sound, not two. */}
      {!settingsOpen &&
        (active.id === GAUNTLET_ID ? (
          <GauntletSettings settings={settings} place="side" />
        ) : (
          <MinigameSettings
            pack={pack}
            content={content}
            minigame={active}
            settings={settings}
            place="side"
          />
        ))}
    </div>
  );
}
