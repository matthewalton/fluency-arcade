import Link from "next/link";
import type { ReactNode } from "react";

import { HotkeyLink } from "../../components/HotkeyLink";

import n from "../../components/nav.module.css";

/** What a card shows: its icon, name, one short line and a chevron. */
export interface CardFace {
  name: string;
  line: string;
  icon: ReactNode;
}

/** A card's insides, the same whether the card is a link or a button. */
export function HubCardFace({ icon, name, line }: CardFace) {
  return (
    <>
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
    </>
  );
}

/** One area's card: its face, all one link; `hotkey` opens it too. */
export function HubCard({
  href,
  hotkey,
  className,
  ...face
}: CardFace & {
  href: string;
  hotkey?: string;
  className: string;
}) {
  const contents = <HubCardFace {...face} />;
  const cardClass = `${n.card} ${className}`;

  return hotkey ? (
    <HotkeyLink href={href} hotkey={hotkey} className={cardClass}>
      {contents}
    </HotkeyLink>
  ) : (
    <Link href={href} className={cardClass}>
      {contents}
    </Link>
  );
}

/**
 * A card a guest can't play (Versus and the daily challenge are for
 * accounts): muted, its chevron hidden but kept so the card keeps its size,
 * and no link, press or hover; announced as a link that is unavailable.
 */
export function LockedHubCard({
  className,
  ...face
}: CardFace & { className: string }) {
  return (
    <div
      role="link"
      aria-disabled="true"
      className={`${n.card} ${className} ${n.cardIdle} ${n.cardLocked}`}
    >
      <HubCardFace {...face} />
    </div>
  );
}
