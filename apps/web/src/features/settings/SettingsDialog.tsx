import type { LanguagePack, PackShell } from "@fluency-arcade/core/packs/types";
import { useTranslations } from "next-intl";

import type { SoloSettings } from "@/features/single-player/soloSettings";

import { Dialog } from "../../components/ui/Dialog";
import { GauntletSettings } from "../gauntlet/GauntletSettings";
import { MinigameSettings } from "../single-player/MinigameSettings";
import {
  cardName,
  GAUNTLET_ID,
  type SoloCard,
} from "../single-player/soloCards";

import tm from "../../components/title.module.css";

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
  const t = useTranslations();

  return (
    <Dialog
      title={cardName(card, t).toUpperCase()}
      closeLabel={t("title.close")}
      onClose={onClose}
      className={tm.settingsDialogFrame}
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
