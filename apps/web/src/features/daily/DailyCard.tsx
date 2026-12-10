"use client";

import type { DailyStatus } from "@fluency-arcade/core/features/daily/daily";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { type ReactNode, useEffect } from "react";

import type { Translator } from "@/i18n/translator";
import { timeLeftLabel, timeLeftText } from "@/lib/dates";
import { useUtcDay } from "@/lib/useUtcDay";

import { FlameIcon } from "../../components/icons/FlameIcon";
import { LockedHubCard } from "../hub/HubCard";

import n from "../../components/nav.module.css";
import game from "../duel/game.module.css";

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
const cardText = (line: ReactNode, t: Translator) => (
  <span className={n.cardText}>
    <span className={n.cardName}>{t("daily.tag")}</span>
    <span className={n.cardLine}>{line}</span>
  </span>
);

/**
 * The daily card in the hub's fallback: its flame, name and chevron as they
 * stand once loaded, and its line's height kept empty (a no-break space), so
 * only the line fills in. The line depends on the account, so it is never
 * guessed: an account never sees a wrong count, nor a guest's line first.
 */
export function DailyCardFrame() {
  const t = useTranslations();

  return (
    <div
      className={`${n.card} ${n.cardDaily} ${n.cardIdle}`}
      aria-hidden="true"
    >
      <FlameIcon className={n.cardIcon} />
      {cardText("\u00a0", t)}
      <Chevron />
    </div>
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
}: {
  status: DailyStatus | null;
  serverNow: number;
}) {
  const t = useTranslations();

  const { day, msLeft } = useUtcDay(serverNow);
  const router = useRouter();
  const stale = status != null && status.day !== day;

  // A new UTC day started while the hub was open: read today's status.
  useEffect(() => {
    if (stale) {
      router.refresh();
    }
  }, [stale, router]);

  // The daily challenge is for accounts (ADR 0008): a guest's card is locked.
  if (!status) {
    return (
      <LockedHubCard
        className={n.cardDaily}
        icon={<FlameIcon className={n.cardIcon} />}
        name={t("daily.tag")}
        line={t("nav.guestLine")}
      />
    );
  }

  const streak =
    status.streak === 1
      ? t("daily.streakOne")
      : t("daily.streak", { n: status.streak });

  // Once done, the card is muted and has nothing to open until tomorrow's
  // challenge. The chevron stays, as in every state, so the card never changes
  // shape; the muted colours alone say done.
  if (status.doneToday) {
    return (
      <div className={`${n.card} ${n.cardDaily} ${n.cardIdle} ${n.cardDone}`}>
        <FlameIcon className={n.cardIcon} />
        {cardText(
          <>
            <span aria-hidden="true">
              {t("daily.next", { streak, time: timeLeftText(msLeft, t) })}
            </span>
            <span className={game.srOnly}>
              {t("daily.nextAria", { streak, time: timeLeftLabel(msLeft, t) })}
            </span>
          </>,
          t,
        )}
        <Chevron />
      </div>
    );
  }

  return (
    <Link href="/daily" className={`${n.card} ${n.cardDaily}`}>
      <FlameIcon className={n.cardIcon} />
      {cardText(streak, t)}
      <Chevron />
    </Link>
  );
}
