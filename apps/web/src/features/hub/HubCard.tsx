import Link from "next/link";
import type { ReactNode } from "react";

import { HotkeyLink } from "../../components/HotkeyLink";

import n from "../../components/nav.module.css";

/** One area's card: its icon, name, one short line and a chevron, all one link; `hotkey` opens it too. */
export function HubCard({
  href,
  hotkey,
  className,
  name,
  line,
  icon,
}: {
  href: string;
  hotkey?: string;
  className: string;
  name: string;
  line: string;
  icon: ReactNode;
}) {
  const contents = (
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
