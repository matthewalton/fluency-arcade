"use client";

import type { SoloSettings } from "@/features/single-player/soloSettings";
import type { useRoomActions } from "@/features/versus/useRoomActions";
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
  plays,
  room,
}: {
  record: SlotRecord;
  settings: SoloSettings;
  raceText: RaceText;
  /** Whether the room may play this game. */
  plays: (m: VersusMinigameId) => boolean;
  /** The room calls, kept by the Versus area so one still pending lands there even if the switch has moved to BOT. */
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
