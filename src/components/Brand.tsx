import Link from "next/link";
import { GAME_NAME } from "@/config/game";
import { fill, strings } from "@/i18n/strings";
import n from "./nav.module.css";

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
