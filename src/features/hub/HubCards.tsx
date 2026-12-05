"use client";

import Link from "next/link";
import { useTranslations } from "next-intl";
import { type ReactNode, useRef } from "react";

import { BookIcon } from "../../components/icons/BookIcon";
import { PodiumIcon } from "../../components/icons/PodiumIcon";
import { HEART_PATH } from "../../components/pixelHeart";
import { useWordbookHref } from "../wordbook/useWordbookHref";
import { useHubKeys } from "./useHubKeys";

import n from "../../components/nav.module.css";

/** The 8×8 pixel play arrow, as an SVG path on a 0 0 8 8 viewBox, at its left edge like the other cards' icons. */
const PLAY_PATH = "M0 0h1v8h-1zM1 1h1v6h-1zM2 2h1v4h-1zM3 3h1v2h-1z";

/**
 * The hub's cards (boards LayoutCalmHub*, LbHub*): one link to each area,
 * `daily`, the daily challenge's card, then LEADERBOARD. STUDY opens the
 * Wordbook as this browser left it for `packId`; a page's fallback, with no
 * pack yet, shows the same cards with STUDY to plain `/wordbook`, their words
 * unseen until the interface language is known. Keys (`useHubKeys`): the arrow keys
 * move between the cards, V opens the Versus area.
 */
export function HubCards({
  daily,
  packId,
}: {
  daily: ReactNode;
  packId?: string;
}) {
  const t = useTranslations();

  const navRef = useRef<HTMLElement>(null);

  useHubKeys(navRef);

  return (
    <nav ref={navRef} className={n.hub} aria-label={t("nav.areasLabel")}>
      <HubCard
        href="/play"
        className={n.cardSingle}
        name={t("nav.single")}
        line={t("nav.singleLine")}
        icon={
          <svg
            viewBox="0 0 8 8"
            className={n.cardIcon}
            shapeRendering="crispEdges"
            aria-hidden="true"
          >
            <path fill="currentColor" d={PLAY_PATH} />
          </svg>
        }
      />
      <HubCard
        href="/versus"
        className={n.cardVersus}
        name={t("nav.versus")}
        line={t("nav.versusLine")}
        icon={
          <svg
            viewBox="0 0 7 6"
            className={n.cardIcon}
            shapeRendering="crispEdges"
            aria-hidden="true"
          >
            <path fill="currentColor" d={HEART_PATH} />
          </svg>
        }
      />
      {packId ? (
        <RememberedStudyCard packId={packId} />
      ) : (
        <StudyCard href="/wordbook" />
      )}
      {daily}
      <HubCard
        href="/leaderboard"
        className={n.cardLeaderboard}
        name={t("nav.leaderboard")}
        line={t("nav.leaderboardLine")}
        icon={<PodiumIcon className={n.cardIcon} />}
      />
    </nav>
  );
}

/** STUDY, to the Wordbook in the tab, search, filters and ORDER this browser remembers for the pack. */
function RememberedStudyCard({ packId }: { packId: string }) {
  return <StudyCard href={useWordbookHref(packId)} />;
}

/** STUDY: the hub card that opens the Wordbook. */
function StudyCard({ href }: { href: string }) {
  const t = useTranslations();

  return (
    <HubCard
      href={href}
      className={n.cardStudy}
      name={t("nav.study")}
      line={t("nav.studyLine")}
      icon={<BookIcon className={n.cardIcon} />}
    />
  );
}

/** One area's card: its icon, name, one short line and a chevron, all one link. */
function HubCard({
  href,
  className,
  name,
  line,
  icon,
}: {
  href: string;
  className: string;
  name: string;
  line: string;
  icon: ReactNode;
}) {
  return (
    <Link href={href} className={`${n.card} ${className}`}>
      {icon}
      <span className={n.cardText}>
        <span className={n.cardName}>{name}</span>
        <span className={n.cardLine}>{line}</span>
      </span>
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
    </Link>
  );
}
