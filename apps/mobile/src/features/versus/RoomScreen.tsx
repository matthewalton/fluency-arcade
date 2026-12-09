import { COUNTDOWN_MS } from "@fluency-arcade/core/config/game";
import { hasForfeitedMatch } from "@fluency-arcade/core/features/versus/versus";
import {
  getPackShell,
  isPackId,
  loadPack,
} from "@fluency-arcade/core/packs/index";
import { useRouter } from "expo-router";
import { type ReactNode, Suspense, use, useEffect } from "react";
import { useTranslations } from "use-intl";

import { Screen } from "@/components/Screen";

import { RoomMessage } from "./RoomMessage";
import { SearchExpired } from "./SearchExpired";
import { useCountdownReached } from "./useCountdownReached";
import {
  type RoomCalls,
  useVersusRoom,
  type VersusRoomState,
} from "./useVersusRoom";
import { VersusDuel } from "./VersusDuel";
import { VersusTypingRace } from "./VersusTypingRace";
import { VersusWaiting } from "./VersusWaiting";

type Ready = Extract<VersusRoomState, { status: "ready" }>;

/**
 * A versus room, as the web's /versus/<code> (ADR 0012): the waiting room,
 * then the countdown and the match, then game over and rematches. MENU
 * leaves the room for the hub; BACK in the waiting room goes back to the
 * screen it came from. Any way out leaves the room.
 */
export function RoomScreen({ code }: { code: string }) {
  const t = useTranslations();
  const router = useRouter();
  const { state, ...room } = useVersusRoom(code);
  // The waiting room holds until the countdown is due, or a player has left before it.
  const first = state.status === "ready" ? state.snapshot.rounds[0] : undefined;
  const inMatch = useCountdownReached(
    first ? first.startsAt - COUNTDOWN_MS : null,
    room.now,
  );

  const roomPackId = state.status === "ready" ? state.snapshot.packId : null;

  // The match's words load while the waiting room shows.
  useEffect(() => {
    const preload = async (id: string) => {
      try {
        await loadPack(id);
      } catch {
        // The match's own load asks again.
      }
    };

    if (roomPackId != null && isPackId(roomPackId)) {
      void preload(roomPackId);
    }
  }, [roomPackId]);

  // The room is left as its screen goes (`useVersusRoom`), whichever way out.
  const menu = () => router.dismissTo("/");

  return (
    <Screen>
      <RoomPhase
        state={state}
        room={room}
        waiting={
          state.status === "ready" &&
          !inMatch &&
          !hasForfeitedMatch(state.snapshot)
        }
        onMenu={menu}
        connecting={<RoomMessage title={t("versus.connecting")} quiet />}
      />
    </Screen>
  );
}

/** What the room shows now: an error, an expired search, connecting, the waiting room or the match. */
function RoomPhase({
  state,
  room,
  waiting,
  onMenu,
  connecting,
}: {
  state: VersusRoomState;
  room: RoomCalls;
  waiting: boolean;
  onMenu: () => void;
  connecting: ReactNode;
}): ReactNode {
  const t = useTranslations();

  if (state.status === "error" && state.error === "left") {
    return (
      <RoomMessage title={t("versus.youLeft")} body={t("versus.youLeftBody")} />
    );
  }

  if (state.status === "expired") {
    return <SearchExpired search={state.search} />;
  }

  if (state.status === "error") {
    return (
      <RoomMessage
        title={
          state.error === "full"
            ? t("versus.full")
            : state.error === "missing"
              ? t("versus.missing")
              : t("versus.joinFailed")
        }
      />
    );
  }

  if (state.status === "loading") {
    return connecting;
  }

  const { packId } = state.snapshot;

  // A room in a pack this build doesn't have (a newer web's).
  if (!isPackId(packId)) {
    return <RoomMessage title={t("versus.joinFailed")} />;
  }

  if (waiting) {
    return (
      <VersusWaiting
        snapshot={state.snapshot}
        seat={state.seat}
        pack={getPackShell(packId)}
      />
    );
  }

  return (
    // The match's words load while the waiting room shows; on a late load the countdown follows them.
    <Suspense fallback={connecting}>
      <RoomMatch state={state} room={room} onMenu={onMenu} />
    </Suspense>
  );
}

/** The match in the room's game; a rematch is a fresh controller (fresh hearts, or a fresh text). */
function RoomMatch({
  state: { snapshot, seat },
  room,
  onMenu,
}: {
  state: Ready;
  room: RoomCalls;
  onMenu: () => void;
}) {
  const pack = use(loadPack(snapshot.packId));
  const { minigame } = snapshot.played;

  return minigame === "typing-race" ? (
    <VersusTypingRace
      key={snapshot.match}
      snapshot={snapshot}
      seat={seat}
      pack={pack}
      room={room}
      onMenu={onMenu}
    />
  ) : (
    <VersusDuel
      key={snapshot.match}
      snapshot={snapshot}
      seat={seat}
      pack={pack}
      room={room}
      minigame={minigame}
      onMenu={onMenu}
    />
  );
}
