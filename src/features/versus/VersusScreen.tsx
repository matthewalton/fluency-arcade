"use client";

import type { ReactNode } from "react";

import { COUNTDOWN_MS, DEFAULT_PACK_ID } from "@/config/game";
import { usePackContent } from "@/features/language/usePackContent";
import { useVersusRoom } from "@/features/versus/useVersusRoom";
import { hasForfeitedMatch } from "@/features/versus/versus";
import { strings } from "@/i18n/strings";
import { useViewportHeight, viewportVars } from "@/lib/useViewportHeight";
import { getPackShell, listPacks } from "@/packs";
import type { LanguagePack, PackShell } from "@/packs/types";

import { PackFonts } from "../../components/PackFonts";
import { packVars } from "../../components/packVars";
import { RoomMessage } from "./RoomMessage";
import { SearchExpired } from "./SearchExpired";
import { useCountdownReached } from "./useCountdownReached";
import { VersusDuel } from "./VersusDuel";
import { VersusTypingRace } from "./VersusTypingRace";
import { VersusWaiting } from "./VersusWaiting";

import n from "../../components/nav.module.css";
import styles from "../duel/game.module.css";

/** A versus room at /versus/<code>: the waiting screen, then the race, then game over and rematches (ADR 0012). */
export function VersusScreen({ code }: { code: string }) {
  const room = useVersusRoom(code);
  const { state } = room;
  // The duel fits the visible height, so a phone keyboard doesn't push it off screen.
  const visible = useViewportHeight();
  const roomPackId =
    state.status === "ready" &&
    listPacks().some((p) => p.id === state.snapshot.packId)
      ? state.snapshot.packId
      : null;
  const pack = getPackShell(roomPackId ?? DEFAULT_PACK_ID);
  // Words and gaps load while the waiting screen shows, only for a room that is open.
  const content = usePackContent(roomPackId);
  // The waiting screen holds until the countdown is due, or a player has left before it.
  const countdownAt =
    state.status === "ready" && state.snapshot.rounds[0]
      ? state.snapshot.rounds[0].startsAt - COUNTDOWN_MS
      : null;
  const inDuel = useCountdownReached(countdownAt, room.now);
  const waiting =
    state.status === "ready" && !inDuel && !hasForfeitedMatch(state.snapshot);

  return (
    // The waiting room takes the menu screens' size step; the duel keeps its own.
    <div
      className={`${styles.page} ${waiting ? n.menuScale : ""}`}
      style={{ ...packVars(pack), ...viewportVars(visible) }}
    >
      <PackFonts pack={pack} />
      <RoomPhase room={room} waiting={waiting} pack={pack} content={content} />
    </div>
  );
}

/** What the room shows now: an error, connecting, the waiting screen or the duel. */
function RoomPhase({
  room,
  waiting,
  pack,
  content,
}: {
  room: ReturnType<typeof useVersusRoom>;
  waiting: boolean;
  pack: PackShell;
  content: LanguagePack | null;
}): ReactNode {
  const { state } = room;

  if (state.status === "error" && state.error === "left") {
    return (
      <RoomMessage
        title={strings.versus.youLeft}
        body={strings.versus.youLeftBody}
      />
    );
  }

  if (state.status === "error") {
    return (
      <RoomMessage
        title={
          state.error === "full"
            ? strings.versus.full
            : state.error === "missing"
              ? strings.versus.missing
              : strings.versus.joinFailed
        }
      />
    );
  }

  if (state.status === "expired") {
    return <SearchExpired search={state.search} />;
  }

  if (state.status === "loading") {
    return <RoomMessage title={strings.versus.connecting} quiet />;
  }

  if (waiting) {
    return (
      <VersusWaiting
        snapshot={state.snapshot}
        seat={state.seat}
        pack={pack}
        content={content}
        onChange={room.changeSettings}
        onLeave={room.leave}
      />
    );
  }

  if (!content) {
    // The duel's words haven't arrived yet; the countdown is on screen again as soon as they do.
    return <RoomMessage title={strings.versus.connecting} quiet />;
  }

  const { minigame } = state.snapshot.played;

  // A rematch is a fresh controller: fresh hearts (or a fresh text) and the countdown again.
  return minigame === "typing-race" ? (
    <VersusTypingRace
      key={state.snapshot.match}
      snapshot={state.snapshot}
      seat={state.seat}
      pack={content}
      room={room}
    />
  ) : (
    <VersusDuel
      key={state.snapshot.match}
      snapshot={state.snapshot}
      seat={state.seat}
      pack={content}
      room={room}
      minigame={minigame}
    />
  );
}
