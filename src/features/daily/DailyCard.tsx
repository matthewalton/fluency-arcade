"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect } from "react";

import type { DailyStatus } from "@/features/daily/daily";
import type { Strings } from "@/i18n/en";
import { fill } from "@/i18n/fill";
import { useStrings } from "@/i18n/StringsProvider";
import { timeLeftText } from "@/lib/dates";
import { useUtcDay } from "@/lib/useUtcDay";

import { FlameIcon } from "../../components/icons/FlameIcon";
import { Button } from "../../components/ui/Button";

import n from "../../components/nav.module.css";

/** The card's chevron, there in every state so the card never changes shape. */
function Chevron() {
  return (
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
}

/** The card's name and its one line. */
const cardText = (line: string, s: Strings["daily"]) => (
  <span className={n.cardText}>
    <span className={n.cardName}>{s.tag}</span>
    <span className={n.cardLine}>{line}</span>
  </span>
);

/**
 * The daily card's frame in the hub's fallback, with nothing in it: the card
 * comes with its streak or nothing at all, so an account never sees it
 * without its count, nor a guest's card first.
 */
export function DailyCardFrame() {
  return (
    <div
      className={`${n.card} ${n.cardDaily} ${n.cardIdle}`}
      aria-hidden="true"
    />
  );
}

/**
 * The hub's fourth card: the daily challenge, and its streak, or the wait for
 * the next one once today's is done. `status` is read with the page, at
 * `serverNow` by the server's clock; null for a guest.
 */
export function DailyCard({
  status,
  serverNow,
  onOpenSignIn,
}: {
  status: DailyStatus | null;
  serverNow: number;
  onOpenSignIn: () => void;
}) {
  const strings = useStrings();
  const s = strings.daily;

  const { day, msLeft } = useUtcDay(serverNow);
  const router = useRouter();
  const stale = status != null && status.day !== day;

  // A new UTC day started while the hub was open: read today's status.
  useEffect(() => {
    if (stale) {
      router.refresh();
    }
  }, [stale, router]);

  // A guest sees the card with a sign-in prompt (ADR 0008).
  if (!status) {
    return (
      <Button className={`${n.card} ${n.cardDaily}`} onClick={onOpenSignIn}>
        <FlameIcon className={n.cardIcon} />
        {cardText(s.guestLine, s)}
        <Chevron />
      </Button>
    );
  }

  const streak =
    status.streak === 1 ? s.streakOne : fill(s.streak, { n: status.streak });

  // Once done, the card is muted and has nothing to open until tomorrow's
  // challenge. The chevron stays, as in every state, so the card never changes
  // shape; the muted colours alone say done.
  if (status.doneToday) {
    return (
      <div className={`${n.card} ${n.cardDaily} ${n.cardIdle} ${n.cardDone}`}>
        <FlameIcon className={n.cardIcon} />
        {cardText(
          fill(s.next, { streak, time: timeLeftText(msLeft, strings) }),
          s,
        )}
        <Chevron />
      </div>
    );
  }

  return (
    <Link href="/daily" className={`${n.card} ${n.cardDaily}`}>
      <FlameIcon className={n.cardIcon} />
      {cardText(streak, s)}
      <Chevron />
    </Link>
  );
}
