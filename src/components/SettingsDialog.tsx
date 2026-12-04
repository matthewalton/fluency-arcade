import { strings } from "@/i18n/strings";
import type { SoloSettings } from "@/lib/soloSettings";
import type { LanguagePack, PackShell } from "@/packs/types";

import { GauntletSettings } from "./GauntletSettings";
import { MinigameSettings } from "./MinigameSettings";
import { cardName, GAUNTLET_ID, type SoloCard } from "./soloCards";
import { Dialog } from "./ui/Dialog";

import t from "./title.module.css";

/** The phone and tablet settings dialog: the active card's settings and how-to panel. */
export function SettingsDialog({
  pack,
  content,
  card,
  settings,
  onClose,
}: {
  pack: PackShell;
  content: LanguagePack | null;
  card: SoloCard;
  settings: SoloSettings;
  onClose: () => void;
}) {
  return (
    <Dialog
      title={cardName(card).toUpperCase()}
      closeLabel={strings.title.close}
      onClose={onClose}
      className={t.settingsDialogFrame}
    >
      {card.id === GAUNTLET_ID ? (
        <GauntletSettings settings={settings} place="dialog" />
      ) : (
        <MinigameSettings
          pack={pack}
          content={content}
          minigame={card}
          settings={settings}
          place="dialog"
        />
      )}
    </Dialog>
  );
}
