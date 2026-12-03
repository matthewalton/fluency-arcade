"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";

import type { VersusMinigameId } from "@/game/minigames/ids";
import type { Difficulty, Direction } from "@/game/types";
import { isRoomCode } from "@/game/versus";
import { strings } from "@/i18n/strings";
import type { PackShell } from "@/packs/types";
import { createRoom, joinRoom } from "@/server/versus";

import { keepSeat } from "./versusSeat";

type Busy = "create" | "join" | null;

/**
 * CREATE ROOM and JOIN, shared by the hub's VERSUS panel and the Versus
 * area. A room runs the given minigame (or draws one for each match from
 * RANDOM's ticked games) with the saved difficulty and
 * direction (the direction only counts for Word Strike) and the language
 * picker's pack; joining by code shows "no room" and "full" before
 * leaving the screen. A reply that comes back after the screen has gone
 * (the player started a duel or opened an area meanwhile) is dropped, so it
 * never pulls them into the room.
 */
export function useRoomActions({
  pack,
  minigame,
  random,
  direction,
  difficulty,
}: {
  pack: PackShell;
  minigame: VersusMinigameId;
  /** RANDOM's ticked games; null for one fixed game. */
  random: readonly VersusMinigameId[] | null;
  direction: Direction;
  difficulty: Difficulty;
}) {
  const router = useRouter();
  const [busy, setBusy] = useState<Busy>(null);
  const [error, setError] = useState<string | null>(null);
  const live = useRef(true);

  useEffect(() => {
    live.current = true;

    return () => {
      live.current = false;
    };
  }, []);

  const go = (roomCode: string, token: string) => {
    keepSeat(roomCode, token);
    router.push(`/versus/${roomCode}`);
  };

  const create = async () => {
    setBusy("create");
    setError(null);
    let made: Awaited<ReturnType<typeof createRoom>> | null;

    try {
      made = await createRoom({
        packId: pack.meta.id,
        minigame,
        random,
        direction,
        difficulty,
      });
    } catch {
      made = null;
    }

    if (!live.current) {
      return;
    }

    if (made) {
      go(made.code, made.token);

      return;
    }

    setBusy(null);
    setError(strings.versus.createFailed);
  };

  const join = async (code: string) => {
    if (!isRoomCode(code)) {
      setError(strings.versus.missing);

      return;
    }

    setBusy("join");
    setError(null);
    let joined: Awaited<ReturnType<typeof joinRoom>> | null;

    try {
      joined = await joinRoom(code);
    } catch {
      joined = null;
    }

    if (!live.current) {
      return;
    }

    if (joined?.ok) {
      go(code, joined.token);

      return;
    }

    setBusy(null);
    setError(
      !joined
        ? strings.versus.joinFailed
        : joined.error === "full"
          ? strings.versus.full
          : strings.versus.missing,
    );
  };

  return { busy, error, clearError: () => setError(null), create, join };
}
