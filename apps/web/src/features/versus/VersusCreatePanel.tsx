"use client";

import type { RaceText } from "@fluency-arcade/core/game/minigames/typing-race/raceText";
import type { PackShell } from "@fluency-arcade/core/packs/types";
import { useTranslations } from "next-intl";

import type { SoloSettings } from "@/features/single-player/soloSettings";
import type { useRoomActions } from "@/features/versus/useRoomActions";
import { raceTextSetting } from "@/game/minigames/typing-race/raceTextSetting";

import { Button } from "../../components/ui/Button";
import { Panel } from "../../components/ui/Panel";
import { PickSettings } from "../single-player/PickSettings";

import styles from "../duel/game.module.css";
import g from "./versusPick.module.css";

/** The Versus area's settings panel: difficulty, direction, text, FIND OPPONENT and the button that makes a room. */
export function VersusCreatePanel({
  pack,
  settings,
  showDirection,
  raceText,
  showRaceText,
  busy,
  find,
  create,
}: {
  pack: PackShell;
  settings: SoloSettings;
  showDirection: boolean;
  /** Typing race's text, remembered like solo's. */
  raceText: RaceText;
  showRaceText: boolean;
} & Pick<ReturnType<typeof useRoomActions>, "busy" | "find" | "create">) {
  const t = useTranslations();

  return (
    <Panel className={g.panel} aria-labelledby="versus-create">
      <h2 id="versus-create" className={styles.srOnly}>
        {t("versus.createTitle")}
      </h2>
      <PickSettings
        pack={pack}
        difficulty={settings.difficulty}
        direction={settings.direction}
        showDirection={showDirection}
        raceText={raceText}
        showRaceText={showRaceText}
        onDifficulty={settings.setDifficulty}
        onDirection={settings.setDirection}
        onRaceText={raceTextSetting.set}
      >
        <Button
          variant="primary"
          className={g.go}
          disabled={busy != null}
          aria-busy={busy === "find" || undefined}
          onClick={() => void find()}
        >
          {busy === "find" ? t("versus.working") : t("versus.findButton")}
        </Button>
        <Button
          variant="primary"
          className={g.go}
          disabled={busy != null}
          aria-busy={busy === "create" || undefined}
          onClick={() => void create()}
        >
          {busy === "create" ? t("versus.working") : t("versus.createButton")}
        </Button>
      </PickSettings>
    </Panel>
  );
}
