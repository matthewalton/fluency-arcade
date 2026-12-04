"use client";

import type { SoloSettings } from "@/features/single-player/soloSettings";
import type { useRoomActions } from "@/features/versus/useRoomActions";
import { useStrings } from "@/i18n/StringsProvider";
import type { PackShell } from "@/packs/types";

import { Button } from "../../components/ui/Button";
import { Panel } from "../../components/ui/Panel";
import { PickSettings } from "../single-player/PickSettings";

import styles from "../duel/game.module.css";
import g from "./versusPick.module.css";

/** The Versus area's settings panel: difficulty, direction, FIND OPPONENT and the button that makes a room. */
export function VersusCreatePanel({
  pack,
  settings,
  showDirection,
  busy,
  find,
  create,
}: {
  pack: PackShell;
  settings: SoloSettings;
  showDirection: boolean;
} & Pick<ReturnType<typeof useRoomActions>, "busy" | "find" | "create">) {
  const strings = useStrings();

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
          aria-busy={busy === "find" || undefined}
          onClick={() => void find()}
        >
          {busy === "find" ? strings.versus.working : strings.versus.findButton}
        </Button>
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
