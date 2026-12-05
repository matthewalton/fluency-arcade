"use client";

import type { SoloSettings } from "@/features/single-player/soloSettings";
import { useRoomActions } from "@/features/versus/useRoomActions";
import type { VersusMinigameId } from "@/game/minigames/shared/ids";
import type { RaceText } from "@/game/minigames/typing-race/raceText";

import { useMenuScreen } from "../../components/MenuScreen";
import { VersusCreatePanel } from "./VersusCreatePanel";
import { VersusJoin } from "./VersusJoin";
import { VersusRecordPanel } from "./VersusRecordPanel";
import type { SlotRecord } from "./VersusRecordSlot";

import ar from "../../components/area.module.css";

/**
 * PLAYER mode beside the Versus game grid: the settings panel that makes a
 * room (FIND OPPONENT, CREATE ROOM), JOIN by code, and the versus record (for
 * a guest, a line and SIGN IN).
 */
export function VersusPlayerSide({
  record,
  settings,
  raceText,
  game,
  random,
  plays,
}: {
  record: SlotRecord;
  settings: SoloSettings;
  raceText: RaceText;
  game: VersusMinigameId;
  /** RANDOM's ticked games; null for one fixed game. */
  random: VersusMinigameId[] | null;
  /** Whether the room may play this game. */
  plays: (m: VersusMinigameId) => boolean;
}) {
  const { pack, account, openSignIn } = useMenuScreen();
  const { direction, difficulty } = settings;
  const { busy, error, clearError, find, create, join } = useRoomActions({
    pack,
    // RANDOM's game is drawn by the server; Word Strike stands in for it here.
    minigame: random ? "word-strike" : game,
    random,
    direction,
    difficulty,
    raceText,
  });

  return (
    <>
      <VersusCreatePanel
        pack={pack}
        settings={settings}
        showDirection={plays("word-strike")}
        raceText={raceText}
        showRaceText={plays("typing-race")}
        busy={busy}
        find={find}
        create={create}
      />

      <VersusJoin busy={busy} join={join} clearError={clearError} />

      {error && (
        <p className={ar.error} role="alert">
          {error}
        </p>
      )}

      <VersusRecordPanel
        account={account}
        openSignIn={openSignIn}
        record={record}
      />
    </>
  );
}
