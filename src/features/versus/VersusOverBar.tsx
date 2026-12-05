"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { type ReactNode, useEffect, useRef, useState } from "react";

import {
  otherSeat,
  type RoomSnapshot,
  type Seat,
} from "@/features/versus/versus";

import { Button, buttonClass } from "../../components/ui/Button";
import { seatName } from "./seatName";

import styles from "../duel/game.module.css";
import v from "./versus.module.css";

/** Focus on REMATCH, or on the way back once the rival has left. */
function useOverFocus(rivalGone: boolean) {
  const buttonRef = useRef<HTMLButtonElement>(null);
  const backRef = useRef<HTMLAnchorElement>(null);

  useEffect(() => {
    (rivalGone ? backRef.current : buttonRef.current)?.focus();
  }, [rivalGone]);

  return { buttonRef, backRef };
}

/**
 * Leaving game over, by MENU, the browser's Back or a swipe, reads the pages
 * again: the match's rounds reached word history after this player's own
 * requests (#425), so the hub the router keeps would miss them (#471).
 */
function useRefreshOnLeave() {
  const router = useRouter();

  useEffect(() => () => router.refresh(), [router]);
}

/**
 * The answer bar at game over: REMATCH, which needs both players. Once the
 * rival asks, their ask shows beside it; once you have, it waits for them. If
 * the rival leaves, only the way back to the hub remains. PLAYER 2 is told
 * when PLAYER 1 changed the settings, which cancels any REMATCH press.
 */
export function VersusOverBar({
  snapshot,
  seat,
  rematch,
  changed,
  leave,
}: {
  snapshot: RoomSnapshot;
  seat: Seat;
  rematch: () => Promise<void>;
  /** What PLAYER 1 changed since game over, if anything: PLAYER 2 is told, as the change cancelled their REMATCH. */
  changed: "game" | "settings" | null;
  leave: () => void;
}) {
  const t = useTranslations();

  const rival = otherSeat(seat);
  const rivalName = seatName(snapshot, rival, t);
  const rivalGone = snapshot.left.includes(rival);
  const asked = snapshot.rematch.includes(seat);
  const rivalAsked = snapshot.rematch.includes(rival);
  const [sending, setSending] = useState(false);
  const { buttonRef, backRef } = useOverFocus(rivalGone);

  useRefreshOnLeave();

  const press = async () => {
    setSending(true);

    // A catch, not `finally`: the React Compiler can't compile `finally`.
    try {
      await rematch();
    } catch {
      // `rematch` refreshes the room itself on a failed send; this only frees the button.
    }

    setSending(false);
  };

  const ask = askLine({
    asked,
    rivalAsked,
    changed: seat === "p2" ? changed : null,
  });
  let note: ReactNode;

  if (rivalGone) {
    note = (
      <Link
        ref={backRef}
        href="/"
        className={buttonClass(`${styles.goldButton} ${v.overBack}`, "primary")}
        onClick={leave}
      >
        {t("versus.backToMenu")}
      </Link>
    );
  } else if (ask) {
    note = (
      <span className={v.overAsk} role="status">
        {t(ask, { rival: rivalName })}
      </span>
    );
  } else {
    const race = snapshot.played.minigame === "typing-race";

    note = (
      <span className={v.overNote}>
        {t(race ? "versus.rematchNoteRace" : "versus.rematchNote")}
      </span>
    );
  }

  return (
    <div className={v.overBar}>
      {note}
      <Button
        ref={buttonRef}
        variant="primary"
        className={`${styles.goldButton} ${v.rematchButton}`}
        onClick={() => void press()}
        disabled={rivalGone || asked || sending}
        aria-pressed={asked}
      >
        {rivalGone ? t("versus.rivalLeft") : t("versus.rematch")}
      </Button>
    </div>
  );
}

/** The line beside REMATCH, if any, by message key: whose press it waits for, else that PLAYER 1 changed the settings. */
function askLine({
  asked,
  rivalAsked,
  changed,
}: {
  asked: boolean;
  rivalAsked: boolean;
  changed: "game" | "settings" | null;
}) {
  if (asked) {
    return "versus.waitingForRival";
  }

  if (rivalAsked) {
    return "versus.rivalWantsRematch";
  }

  if (!changed) {
    return null;
  }

  return changed === "game" ? "versus.changedGame" : "versus.changedSettings";
}
