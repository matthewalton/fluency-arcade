import {
  roomActionsReducer,
  START,
} from "@fluency-arcade/core/features/versus/roomActions";
import { isRoomCode } from "@fluency-arcade/core/features/versus/versus";
import type { VersusMinigameId } from "@fluency-arcade/core/game/minigames/shared/ids";
import type { RaceText } from "@fluency-arcade/core/game/minigames/typing-race/raceText";
import type { Difficulty, Direction } from "@fluency-arcade/core/game/types";
import type { PackShell } from "@fluency-arcade/core/packs/types";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { useLayoutEffect, useReducer, useRef } from "react";

import { createRoom, joinRoom } from "@/features/versus/server/versus";
import { findOpponent } from "@/features/versus/server/versusSearch";

import { keepSeat } from "./versusSeat";

/**
 * FIND OPPONENT, CREATE ROOM and JOIN, shared by the hub's VERSUS panel and the Versus
 * area. A room runs the given minigame (or draws one for each match from
 * RANDOM's ticked games) with the saved difficulty and
 * direction (the direction only counts for Word Strike) and the language
 * picker's pack; joining by code shows "no room" and "full" before
 * leaving the screen. A reply that comes back after the screen has gone
 * (the player started a duel or opened an area meanwhile) is dropped, so it
 * never pulls them into the room. Leaving the screen readies both buttons
 * again, because cacheComponents keeps its state for the way back.
 */
export function useRoomActions({
  pack,
  minigame,
  random,
  direction,
  difficulty,
  raceText,
}: {
  pack: PackShell;
  minigame: VersusMinigameId;
  /** RANDOM's ticked games; null for one fixed game. */
  random: readonly VersusMinigameId[] | null;
  direction: Direction;
  difficulty: Difficulty;
  raceText: RaceText;
}) {
  const t = useTranslations();

  const router = useRouter();
  const [{ busy, error }, dispatch] = useReducer(roomActionsReducer, START);
  // Counts the times the screen has gone (hidden by cacheComponents or
  // unmounted). A request keeps the count it started with and drops its reply
  // if the screen went meanwhile, even if the player has come back since.
  const departures = useRef(0);

  // A layout effect, as the preserving-UI-state guide does it: the reset
  // runs before the screen hides, so the way back never flashes a busy button.
  useLayoutEffect(
    () => () => {
      departures.current += 1;
      dispatch({ type: "left" });
    },
    [],
  );

  const go = (roomCode: string, token: string, stranger = false) => {
    keepSeat(roomCode, token, stranger);
    router.push(`/versus/${roomCode}`);
  };

  /** FIND OPPONENT or CREATE ROOM: both take a seat with the panel's settings. */
  const seat = async (busy: "find" | "create") => {
    const visit = departures.current;

    dispatch({ type: "start", busy });
    const take = busy === "find" ? findOpponent : createRoom;
    let taken: Awaited<ReturnType<typeof createRoom>>;

    try {
      taken = await take({
        packId: pack.meta.id,
        minigame,
        random,
        direction,
        difficulty,
        raceText,
      });
    } catch {
      taken = null;
    }

    if (departures.current !== visit) {
      return;
    }

    if (taken) {
      go(taken.code, taken.token, busy === "find");

      return;
    }

    dispatch({
      type: "failed",
      error:
        busy === "find" ? t("versus.findFailed") : t("versus.createFailed"),
    });
  };

  const join = async (code: string) => {
    if (!isRoomCode(code)) {
      dispatch({ type: "failed", error: t("versus.missing") });

      return;
    }

    const visit = departures.current;

    dispatch({ type: "start", busy: "join" });
    let joined: Awaited<ReturnType<typeof joinRoom>> | null;

    try {
      joined = await joinRoom(code);
    } catch {
      joined = null;
    }

    if (departures.current !== visit) {
      return;
    }

    if (joined?.ok) {
      go(code, joined.token);

      return;
    }

    dispatch({
      type: "failed",
      error: !joined
        ? t("versus.joinFailed")
        : joined.error === "full"
          ? t("versus.full")
          : t("versus.missing"),
    });
  };

  return {
    busy,
    error,
    clearError: () => {
      dispatch({ type: "cleared" });
    },
    find: () => seat("find"),
    create: () => seat("create"),
    join,
  };
}
