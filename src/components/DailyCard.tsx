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

/** The hub's fourth card: the daily challenge, and its streak, or the wait for the next one once today's is done. */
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

  /** The card's name and its one line; a non-breaking space holds the line's height until it loads. */
  const text = (line: string) => (
    <span className={n.cardText}>
      <span className={n.cardName}>{s.tag}</span>
      <span className={n.cardLine}>{line || "\u00a0"}</span>
    </span>
  );

  // A guest sees the card with a sign-in prompt (ADR 0008).
  if (!account.pending && !userId) {
    return (
      <Button className={`${n.card} ${n.cardDaily}`} onClick={onOpenSignIn}>
        {icon}
        {text(s.guestLine)}
        {chevron}
      </Button>
    );
  }

  // Until the session and the daily status are known the card is a plain box,
  // so an account never sees the guest card first.
  if (!status) {
    return (
      <div className={`${n.card} ${n.cardDaily} ${n.cardIdle}`}>
        {icon}
        {text("")}
      </div>
    );
  }

  const streak =
    status.streak === 1 ? s.streakOne : fill(s.streak, { n: status.streak });

  // Once done, the card is muted and has nothing to open until tomorrow's challenge.
  if (status.doneToday) {
    return (
      <div className={`${n.card} ${n.cardDaily} ${n.cardIdle} ${n.cardDone}`}>
        {icon}
        {text(fill(s.next, { streak, time: timeLeftText(msLeft) }))}
      </div>
    );
  }

  return (
    <Link href="/daily" className={`${n.card} ${n.cardDaily}`}>
      {icon}
      {text(streak)}
      {chevron}
    </Link>
  );
}
