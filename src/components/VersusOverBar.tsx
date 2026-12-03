"use client";

import Link from "next/link";
import { type ReactNode, useEffect, useRef, useState } from "react";

import { otherSeat, type RoomSnapshot, type Seat } from "@/game/versus";
import { fill, strings } from "@/i18n/strings";

import { seatName } from "./seatName";
import { Button, buttonClass } from "./ui/Button";

import styles from "./game.module.css";
import v from "./versus.module.css";

/**
 * The answer bar at game over: REMATCH, which needs both players. Once the
 * rival asks, their ask shows beside it; once you have, it waits for them. If
 * the rival leaves, only the way back to the hub remains.
 */
export function VersusOverBar({
  snapshot,
  seat,
  rematch,
  leave,
}: {
  snapshot: RoomSnapshot;
  seat: Seat;
  rematch: () => Promise<void>;
  leave: () => void;
}) {
  const rival = otherSeat(seat);
  const rivalName = seatName(snapshot, rival);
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
  } else if (asked) {
    note = (
      <span className={v.overAsk} role="status">
        {fill(strings.versus.waitingForRival, { rival: rivalName })}
      </span>
    );
  } else if (rivalAsked) {
    note = (
      <span className={v.overAsk} role="status">
        {fill(strings.versus.rivalWantsRematch, { rival: rivalName })}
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
