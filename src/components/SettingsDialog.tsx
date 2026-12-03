import type { Minigame } from "@/game/types";
import { strings } from "@/i18n/strings";
import type { SoloSettings } from "@/lib/soloSettings";
import type { LanguagePack, PackShell } from "@/packs/types";

import { MinigameSettings } from "./MinigameSettings";
import { Dialog } from "./ui/Dialog";

import t from "./title.module.css";

/** The phone and tablet settings dialog: the active minigame's settings and how-to panel. */
export function SettingsDialog({
  pack,
  content,
  minigame,
  settings,
  onClose,
}: {
  pack: PackShell;
  content: LanguagePack | null;
  minigame: Minigame;
  settings: SoloSettings;
  onClose: () => void;
}) {
  const name = strings.modes[minigame.id] ?? minigame.id;

  return (
    <Dialog
      title={name.toUpperCase()}
      closeLabel={strings.title.close}
      onClose={onClose}
      className={t.settingsDialogFrame}
    >
      <MinigameSettings
        pack={pack}
        content={content}
        minigame={minigame}
        settings={settings}
        place="dialog"
      />
    </Dialog>
  );
}
