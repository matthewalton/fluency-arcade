"use client";

import type { SoloSettings } from "@/features/single-player/soloSettings";
import type { useRoomActions } from "@/features/versus/useRoomActions";
import { strings } from "@/i18n/strings";
import type { PackShell } from "@/packs/types";

import { Button } from "../../components/ui/Button";
import { Panel } from "../../components/ui/Panel";
import { PickSettings } from "../single-player/PickSettings";

import styles from "../duel/game.module.css";
import g from "./versusPick.module.css";

/** The Versus area's settings panel: difficulty, direction and the button that makes a room. */
export function VersusCreatePanel({
  pack,
  settings,
  showDirection,
  busy,
  create,
}: {
  pack: PackShell;
  settings: SoloSettings;
  showDirection: boolean;
} & Pick<ReturnType<typeof useRoomActions>, "busy" | "create">) {
  return (
    <Panel className={g.panel} aria-labelledby="versus-create">
      <h2 id="versus-create" className={styles.srOnly}>
        {strings.versus.createTitle}
      </h2>
      <PickSettings
        pack={pack}
        difficulty={settings.difficulty}
        direction={settings.direction}
        showDirection={showDirection}
        onDifficulty={settings.setDifficulty}
        onDirection={settings.setDirection}
      >
        <Button
          variant="primary"
          className={g.go}
          disabled={busy != null}
          aria-busy={busy === "create" || undefined}
          onClick={() => void create()}
        >
          {busy === "create"
            ? strings.versus.working
            : strings.versus.createButton}
        </Button>
      </PickSettings>
    </Panel>
  );
}
