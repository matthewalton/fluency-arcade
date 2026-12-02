import Link from "next/link";
import { GAME_NAME } from "@/config/game";
import { fill, strings } from "@/i18n/strings";
import n from "./nav.module.css";

/** The 7×6 pixel heart, as an SVG path on a 0 0 7 6 viewBox. */
export const HEART_PATH = "M1 0h2v1h-2zM4 0h2v1h-2zM0 1h7v2h-7zM1 3h5v1h-5zM2 4h3v1h-3zM3 5h1v1h-1z";

/**
 * The hi-score bars logo (public/brand/). In the hub's top bar it is the
 * page heading: the icon and the FLUENCY / ARCADE wordmark, a quiet link to
 * the language screen whose only signs are the hover and the focus ring
 * (board LangHomeC). Centred over the language step's heading it adds the
 * streak meter and plays its rise once.
 */
export function Brand({ place }: { place: "topBar" | "languageStep" }) {
  if (place === "topBar") {
    return (
      <h1 className={n.brandHeading}>
        <Link href="/language" className={n.brandLink} aria-label={fill(strings.nav.logoAria, { game: GAME_NAME })}>
          <span className={n.logoBar} aria-hidden="true" />
        </Link>
      </h1>
    );
  }
  return <span className={n.logoRise} role="img" aria-label={GAME_NAME} />;
}
