import type { SoloSettings } from "@/features/single-player/soloSettings";
import { useStrings } from "@/i18n/StringsProvider";
import type { LanguagePack, PackShell } from "@/packs/types";

import { Dialog } from "../../components/ui/Dialog";
import { GauntletSettings } from "../gauntlet/GauntletSettings";
import { MinigameSettings } from "../single-player/MinigameSettings";
import {
  cardName,
  GAUNTLET_ID,
  type SoloCard,
} from "../single-player/soloCards";

import t from "../../components/title.module.css";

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
  const strings = useStrings();

  return (
    <Dialog
      title={cardName(card, strings).toUpperCase()}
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
