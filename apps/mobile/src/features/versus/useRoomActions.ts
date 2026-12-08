import {
  roomActionsReducer,
  START,
} from "@fluency-arcade/core/features/versus/roomActions";
import { isRoomCode } from "@fluency-arcade/core/features/versus/versus";
import type { RoomChoice } from "@fluency-arcade/core/features/versus/versusRounds";
import { useRouter } from "expo-router";
import { useReducer } from "react";
import { useTranslations } from "use-intl";

import { keepSeat } from "./roomSeats";
import { createRoom, findOpponent, joinRoom } from "./versusApi";

/**
 * FIND OPPONENT, CREATE ROOM and JOIN on the Versus page (FIND OPPONENT
 * also on SEARCH AGAIN), as the web's `useRoomActions`: each takes a seat
 * and opens the room, or says why it couldn't.
 */
export function useRoomActions(
  choice: RoomChoice & { packId: string },
  /** Open the room in place of this screen (SEARCH AGAIN, over an expired room) rather than on top of it. */
  replace = false,
) {
  const t = useTranslations();
  const router = useRouter();
  const [{ busy, error }, dispatch] = useReducer(roomActionsReducer, START);

  const go = (code: string, token: string) => {
    keepSeat(code, token);
    dispatch({ type: "left" });
    const to = { pathname: "/versus/[code]", params: { code } } as const;

    if (replace) {
      router.replace(to);
    } else {
      router.push(to);
    }
  };

  /** FIND OPPONENT or CREATE ROOM: both take a seat with the room settings. */
  const seat = async (busy: "find" | "create") => {
    dispatch({ type: "start", busy });
    let taken: Awaited<ReturnType<typeof createRoom>>;

    try {
      taken = await (busy === "find" ? findOpponent : createRoom)(choice);
    } catch {
      taken = null;
    }

    if (taken) {
      go(taken.code, taken.token);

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

    dispatch({ type: "start", busy: "join" });
    let joined: Awaited<ReturnType<typeof joinRoom>> | null;

    try {
      joined = await joinRoom(code);
    } catch {
      joined = null;
    }

    if (joined && "token" in joined) {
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
    clearError: () => dispatch({ type: "cleared" }),
    find: () => seat("find"),
    create: () => seat("create"),
    join,
  };
}
