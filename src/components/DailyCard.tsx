"use client";

import Link from "next/link";

import { fill, strings } from "@/i18n/strings";
import { timeLeftText } from "@/lib/dates";
import type { Account } from "@/lib/useAccount";
import { useDaily, useUtcDay } from "@/lib/useDaily";

import { FlameIcon } from "./FlameIcon";
import { Button } from "./ui/Button";

import n from "./nav.module.css";

const s = strings.daily;

/** The hub's fourth card: the daily challenge, its streak, and PLAY or the wait for the next one. */
export function DailyCard({
  packId,
  account,
  onOpenSignIn,
}: {
  packId: string;
  account: Account;
  onOpenSignIn: () => void;
}) {
  const { day, msLeft } = useUtcDay();
  const userId = account.user?.id ?? null;
  const status = useDaily(userId, packId, day);

  const icon = <FlameIcon className={n.cardIcon} />;
  const chevron = (
    <svg
      viewBox="0 0 3 5"
      className={n.cardChevron}
      shapeRendering="crispEdges"
      aria-hidden="true"
    >
      <path
        fill="currentColor"
        d="M0 0h1v1h-1zM1 1h1v1h-1zM2 2h1v1h-1zM1 3h1v1h-1zM0 4h1v1h-1z"
      />
    </svg>
  );

  // Until the session is known the card is empty, so an account never sees the guest card first.
  if (account.pending) {
    return (
      <div className={`${n.card} ${n.cardDaily} ${n.cardIdle}`}>
        {icon}
        <span className={n.cardText}>
          <span className={n.cardName}>{s.tag}</span>
        </span>
      </div>
    );
  }

  // A guest sees the card with a sign-in prompt (ADR 0008).
  if (!userId) {
    return (
      <Button className={`${n.card} ${n.cardDaily}`} onClick={onOpenSignIn}>
        {icon}
        <span className={n.cardText}>
          <span className={n.cardName}>{s.tag}</span>
          <span className={n.cardLine}>{s.guestLine}</span>
        </span>
        {chevron}
      </Button>
    );
  }

  const streak = status
    ? status.streak === 1
      ? s.streakOne
      : fill(s.streak, { n: status.streak })
    : "";
  const text = (
    <span className={n.cardText}>
      <span className={n.cardName}>{s.tag}</span>
      <span className={n.cardLine}>{streak}</span>
      <span className={`${n.cardLine} ${n.cardAction}`}>
        {status?.doneToday ? (
          <>
            {s.done}
            <span className={n.cardWait}>
              {fill(s.next, { time: timeLeftText(msLeft) })}
            </span>
          </>
        ) : status ? (
          s.play
        ) : (
          ""
        )}
      </span>
    </span>
  );

  // Once done, the card has nothing to open until tomorrow's challenge.
  if (!status || status.doneToday) {
    return (
      <div className={`${n.card} ${n.cardDaily} ${n.cardIdle}`}>
        {icon}
        {text}
      </div>
    );
  }

  return (
    <Link href="/daily" className={`${n.card} ${n.cardDaily}`}>
      {icon}
      {text}
      {chevron}
    </Link>
  );
}
