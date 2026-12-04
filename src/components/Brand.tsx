"use client";

import Link from "next/link";

import { GAME_NAME } from "@/config/game";
import { fill } from "@/i18n/fill";
import { useStrings } from "@/i18n/StringsProvider";

import n from "./nav.module.css";

/**
 * The hi-score bars logo (public/brand/). In the hub's top bar it is the
 * page heading: the icon and the FLUENCY / ARCADE wordmark, a quiet link to
 * the language screen whose only signs are the hover and the focus ring
 * (board LangHomeC). On a public language page it is a plain link home,
 * not the heading, since the language's name is. Centred over the language
 * step's heading it adds the streak meter and plays its rise once.
 */
export function Brand({
  place,
}: {
  place: "topBar" | "publicPage" | "languageStep";
}) {
  const strings = useStrings();

  if (place === "topBar") {
    return (
      <h1 className={n.brandHeading}>
        <Link
          href="/language"
          className={n.brandLink}
          aria-label={fill(strings.nav.logoAria, { game: GAME_NAME })}
        >
          <span className={n.logoBar} aria-hidden="true" />
        </Link>
      </h1>
    );
  }

  if (place === "publicPage") {
    return (
      <Link
        href="/"
        className={n.brandLink}
        aria-label={fill(strings.learn.logoAria, { game: GAME_NAME })}
      >
        <span className={n.logoBar} aria-hidden="true" />
      </Link>
    );
  }

  return <span className={n.logoRise} role="img" aria-label={GAME_NAME} />;
}
