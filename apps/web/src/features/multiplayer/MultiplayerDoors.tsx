import Link from "next/link";
import { getTranslations } from "next-intl/server";
import type { ReactNode } from "react";

import { ArrowNav } from "../../components/ArrowNav";
import { HEART_PATH } from "../../components/pixelHeart";
import { SWORD_PATHS } from "../../components/pixelSwords";

import n from "../../components/nav.module.css";
import m from "./multiplayer.module.css";

/** One door: its icon (or a scene, on Single player's WORDBIES), name, one line, its action, and Arena's rating plate. */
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
    <Link href={href} className={`${m.door} ${className}`}>
      {icon}
      <span className={m.doorName}>{name}</span>
      <span className={m.doorLine}>{line}</span>
      <span className={m.doorAction}>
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

/**
 * The Multiplayer page's two doors (board ArMpPickADesk, A · Doors): VERSUS
 * opens the Versus area as before; ARENA starts FIND OPPONENT and shows the
 * account's Arena rating in the current pack. `rating` is null when it
 * couldn't be read and undefined in the page's fallback: the plate keeps its
 * size with no number, never a guessed one.
 */
export async function MultiplayerDoors({ rating }: { rating?: number | null }) {
  const t = await getTranslations();

  return (
    <ArrowNav className={m.doors} aria-label={t("multiplayer.modesLabel")}>
      <Door
        href="/versus"
        className={m.doorVersus}
        icon={
          <svg
            viewBox="0 0 7 6"
            className={m.doorIcon}
            shapeRendering="crispEdges"
            aria-hidden="true"
          >
            <path fill="currentColor" d={HEART_PATH} />
          </svg>
        }
        name={t("nav.versus")}
        line={t("multiplayer.versusLine")}
        action={t("multiplayer.versusAction")}
      />
      <Door
        href="/arena"
        className={m.doorArena}
        icon={
          <svg
            viewBox="0 0 8 8"
            className={m.doorIcon}
            shapeRendering="crispEdges"
            aria-hidden="true"
          >
            <path fill="currentColor" d={SWORD_PATHS[0]} />
            <path className={n.cardIconSecond} d={SWORD_PATHS[1]} />
          </svg>
        }
        name={t("nav.arena")}
        line={t("multiplayer.arenaLine")}
        action={t("multiplayer.arenaAction")}
        plate={
          <span className={m.plate}>
            <span className={m.plateNum}>{rating ?? " "}</span>
            <span className={m.plateLabel}>{t("multiplayer.rating")}</span>
          </span>
        }
      />
    </ArrowNav>
  );
}
