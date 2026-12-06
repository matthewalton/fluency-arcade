"use client";

import type { VersusMinigameId } from "@fluency-arcade/core/game/minigames/shared/ids";
import type { RaceText } from "@fluency-arcade/core/game/minigames/typing-race/raceText";

import type { SoloSettings } from "@/features/single-player/soloSettings";
import type { useRoomActions } from "@/features/versus/useRoomActions";

import { useMenuScreen } from "../../components/MenuScreen";
import { VersusCreatePanel } from "./VersusCreatePanel";
import { VersusJoin } from "./VersusJoin";
import { VersusRecordPanel } from "./VersusRecordPanel";
import type { SlotRecord } from "./VersusRecordSlot";

import ar from "../../components/area.module.css";

/**
 * Beside the Versus game grid: the settings panel that makes a
 * room (FIND OPPONENT, CREATE ROOM), JOIN by code, and the versus record (for
 * a guest, a line and SIGN IN).
 */
export function VersusPlayerSide({
  record,
  settings,
  raceText,
  plays,
  room,
}: {
  record: SlotRecord;
  settings: SoloSettings;
  raceText: RaceText;
  /** Whether the room may play this game. */
  plays: (m: VersusMinigameId) => boolean;
  /** The room calls, made by the Versus area from the game picked on its grid. */
  room: ReturnType<typeof useRoomActions>;
}) {
  const { pack, account, openSignIn } = useMenuScreen();
  const { busy, error, clearError, find, create, join } = room;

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
