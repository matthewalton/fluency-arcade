import Link from "next/link";
import { GAME_NAME } from "@/config/game";
import { fill, strings } from "@/i18n/strings";
import n from "./nav.module.css";

/** The 7×6 pixel heart, as an SVG path on a 0 0 7 6 viewBox. */
export const HEART_PATH = "M1 0h2v1h-2zM4 0h2v1h-2zM0 1h7v2h-7zM1 3h5v1h-5zM2 4h3v1h-3zM3 5h1v1h-1z";

function BrandHeart() {
  return (
    <svg viewBox="0 0 7 6" className={n.brandHeart} shapeRendering="crispEdges" aria-hidden="true">
      <path fill="var(--player)" d={HEART_PATH} />
      <rect x={1} y={1} width={1} height={1} fill="#fff" />
    </svg>
  );
}

/**
 * The game's name after the player's heart: the page heading in the hub's
 * top bar, or small and centred over the language step's heading. With
 * `languageHref` it is a quiet link to the language screen: its only signs
 * are the accent hover and the focus ring (board LangHomeC).
 */
export function Brand({ centred = false, languageHref }: { centred?: boolean; languageHref?: string }) {
  const name = GAME_NAME.toUpperCase();
  if (languageHref) {
    return (
      <h1 className={`${n.brand} ${n.brandHeading}`}>
        <Link href={languageHref} className={`${n.brand} ${n.brandLink}`} aria-label={fill(strings.nav.logoAria, { game: name })}>
          <BrandHeart />
          <span className={n.brandName}>{name}</span>
        </Link>
      </h1>
    );
  }
  return (
    <div className={`${n.brand} ${centred ? n.brandCentred : ""}`}>
      <BrandHeart />
      {centred ? <span className={n.brandName}>{name}</span> : <h1 className={n.brandName}>{name}</h1>}
    </div>
  );
}
