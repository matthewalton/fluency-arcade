"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { type ReactNode, useEffect } from "react";

import { dailyWords, utcDay } from "@/game/daily";
import { strings } from "@/i18n/strings";
import type { Account } from "@/lib/useAccount";
import type { LanguagePack } from "@/packs/types";

import { BookIcon } from "./BookIcon";
import { Brand } from "./Brand";
import { DailyCard } from "./DailyCard";
import { HubCoach } from "./HubCoach";
import { LegalLinks } from "./LegalLinks";
import { MenuScreen } from "./MenuScreen";
import { HEART_PATH } from "./pixelHeart";
import { TopBar } from "./TopBar";

import n from "./nav.module.css";

const s = strings.nav;

/** The 8×8 pixel play arrow, as an SVG path on a 0 0 8 8 viewBox, at its left edge like the other cards' icons. */
const PLAY_PATH = "M0 0h1v8h-1zM1 1h1v6h-1zM2 2h1v4h-1zM3 3h1v2h-1z";

/** `/` once a language is chosen: the hub, Stik's coach strip over its cards, and the Privacy, Terms and Credits links under them. */
export function HubScreen() {
  return (
    <MenuScreen
      bar={({ pack, account, openSignIn }) => (
        <TopBar
          lead={<Brand place="topBar" />}
          pack={pack}
          account={account}
          onOpenSignIn={openSignIn}
        />
      )}
    >
      {({ content, pack, account, openSignIn }) => (
        <>
          <HubCoach
            content={content}
            packId={pack.meta.id}
            account={account}
            onOpenSignIn={openSignIn}
          />
          <Hub
            content={content}
            packId={pack.meta.id}
            account={account}
            onOpenSignIn={openSignIn}
          />
          <LegalLinks />
        </>
      )}
    </MenuScreen>
  );
}

/**
 * The hub (boards LayoutCalmHub*): the area cards, each one link to its area, and the daily challenge's card.
 */
function Hub({
  content,
  packId,
  account,
  onOpenSignIn,
}: {
  content: LanguagePack | null;
  packId: string;
  account: Account;
  onOpenSignIn: () => void;
}) {
  const router = useRouter();

  // V opens the Versus area, unless typing or a dialog or a menu is open.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (
        e.key.toLowerCase() !== "v" ||
        e.altKey ||
        e.ctrlKey ||
        e.metaKey ||
        e.repeat
      ) {
        return;
      }

      if (
        e.target instanceof Element &&
        e.target.closest('input, textarea, [role="dialog"], [role="menu"]')
      ) {
        return;
      }

      e.preventDefault();
      router.push("/versus");
    };

    window.addEventListener("keydown", onKey);

    return () => window.removeEventListener("keydown", onKey);
  }, [router]);

  return (
    <nav className={n.hub} aria-label={s.areasLabel}>
      <HubCard
        href="/play"
        className={n.cardSingle}
        name={s.single}
        line={s.singleLine}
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
        name={s.versus}
        line={s.versusLine}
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
      <HubCard
        href="/study"
        className={n.cardStudy}
        name={s.study}
        line={s.studyLine}
        icon={<BookIcon className={n.cardIcon} />}
      />
      {/* A pack with no daily set has no card. */}
      {(!content || dailyWords(content, utcDay(new Date())).length > 0) && (
        <DailyCard
          packId={packId}
          account={account}
          onOpenSignIn={onOpenSignIn}
        />
      )}
    </nav>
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
