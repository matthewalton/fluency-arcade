import Link from "next/link";
import type { ReactNode } from "react";

import d from "./doors.module.css";

/** One door on a doors page (Multiplayer, Single player): its icon or scene, name, one line, its action, and a plate (Arena's rating, Wordbies' BEST). */
export function Door({
  href,
  className,
  icon,
  name,
  line,
  action,
  plate,
}: {
  href: string;
  className: string;
  icon: ReactNode;
  name: string;
  line: string;
  action: string;
  plate?: ReactNode;
}) {
  return (
    <Link href={href} className={`${d.door} ${className}`}>
      {icon}
      <span className={d.doorName}>{name}</span>
      <span className={d.doorLine}>{line}</span>
      <span className={d.doorAction}>
        {action}
        <svg viewBox="0 0 3 5" shapeRendering="crispEdges" aria-hidden="true">
          <path
            fill="currentColor"
            d="M0 0h1v1h-1zM1 1h1v1h-1zM2 2h1v1h-1zM1 3h1v1h-1zM0 4h1v1h-1z"
          />
        </svg>
      </span>
      {plate}
    </Link>
  );
}
