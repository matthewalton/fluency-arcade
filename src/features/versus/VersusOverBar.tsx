"use client";

import Link from "next/link";
import { type ReactNode, useEffect, useRef, useState } from "react";

import {
  otherSeat,
  type RoomSnapshot,
  type Seat,
} from "@/features/versus/versus";
import type { Strings } from "@/i18n/en";
import { fill } from "@/i18n/fill";
import { useStrings } from "@/i18n/StringsProvider";

import { Button, buttonClass } from "../../components/ui/Button";
import { seatName } from "./seatName";

import styles from "../duel/game.module.css";
import v from "./versus.module.css";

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
  const strings = useStrings();

  const rival = otherSeat(seat);
  const rivalName = seatName(snapshot, rival, strings);
  const rivalGone = snapshot.left.includes(rival);
  const asked = snapshot.rematch.includes(seat);
  const rivalAsked = snapshot.rematch.includes(rival);
  const [sending, setSending] = useState(false);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const backRef = useRef<HTMLAnchorElement>(null);

  useEffect(() => {
    (rivalGone ? backRef.current : buttonRef.current)?.focus();
  }, [rivalGone]);

  const press = async () => {
    setSending(true);

    try {
      await rematch();
    } finally {
      setSending(false);
    }
  };

  const ask = askLine(
    {
      asked,
      rivalAsked,
      changed: seat === "p2" ? changed : null,
    },
    strings,
  );
  let note: ReactNode;

  if (rivalGone) {
    note = (
      <Link
        ref={backRef}
        href="/"
        className={buttonClass(`${styles.goldButton} ${v.overBack}`, "primary")}
        onClick={leave}
      >
        {strings.versus.backToMenu}
      </Link>
    );
  } else if (ask) {
    note = (
      <span className={v.overAsk} role="status">
        {fill(ask, { rival: rivalName })}
      </span>
    );
  } else {
    note = <span className={v.overNote}>{strings.versus.rematchNote}</span>;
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
        {rivalGone ? strings.versus.rivalLeft : strings.versus.rematch}
      </Button>
    </div>
  );
}

/** The line beside REMATCH, if any: whose press it waits for, else that PLAYER 1 changed the settings. */
function askLine(
  {
    asked,
    rivalAsked,
    changed,
  }: {
    asked: boolean;
    rivalAsked: boolean;
    changed: "game" | "settings" | null;
  },
  strings: Strings,
): string | null {
  if (asked) {
    return strings.versus.waitingForRival;
  }

  if (rivalAsked) {
    return strings.versus.rivalWantsRematch;
  }

  if (!changed) {
    return null;
  }

  return changed === "game"
    ? strings.versus.changedGame
    : strings.versus.changedSettings;
}
