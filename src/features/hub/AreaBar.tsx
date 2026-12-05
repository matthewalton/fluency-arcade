import Link from "next/link";
import { getTranslations } from "next-intl/server";
import type { ReactNode } from "react";

import { getShellTranslations } from "@/i18n/shellTranslations";
import type { Translator } from "@/i18n/translator";

import { EscapeBack } from "../../components/EscapeBack";
import { TopBar } from "../../components/TopBar";

import n from "../../components/nav.module.css";

type Area = "single" | "versus";
/** A screen under the shared top bar: an area, the Wordbook (the hub's Study card), the leaderboards, or a legal page (Credits among them). */
export type BarScreen =
  Area | "wordbook" | "leaderboard" | "privacy" | "terms" | "credits";

/** Each screen's title and title strip colour. */
function screens(t: Translator) {
  return {
    single: { name: t("nav.single"), strip: n.areaSingle },
    versus: { name: t("nav.versus"), strip: n.areaVersus },
    wordbook: { name: t("wordbook.title"), strip: n.areaStudy },
    leaderboard: {
      name: t("nav.leaderboard"),
      strip: n.areaLeaderboard,
    },
    privacy: {
      name: t("legal.privacyTitle").toUpperCase(),
      strip: n.areaLegal,
    },
    terms: {
      name: t("legal.termsTitle").toUpperCase(),
      strip: n.areaLegal,
    },
    credits: {
      name: t("legal.creditsTitle").toUpperCase(),
      strip: n.areaLegal,
    },
  } as const satisfies Record<
    BarScreen,
    { name: string; strip: string | undefined }
  >;
}

/**
 * An area screen's top bar (board LayoutSet): BACK (`<` alone on a phone),
 * the screen's title strip in its colour beside it, the sound button and
 * the account. BACK goes to the hub. Escape goes back too, unless a
 * menu or dialog is open (it closes that instead) or the player is typing
 * (a room code, say). `shell` is for the static shell and the pages outside
 * a pack, which are in the default interface language.
 */
export async function AreaBar({
  screen,
  shell = false,
  account,
}: {
  screen: BarScreen;
  shell?: boolean;
  /** The `AccountCorner`; undefined in a page's fallback, before the account is read; null on a page that reads no account. */
  account?: ReactNode;
}) {
  const t = shell ? await getShellTranslations() : await getTranslations();
  const { name, strip } = screens(t)[screen];

  return (
    <TopBar
      lead={
        <>
          <EscapeBack href="/" />
          <Link href="/" className={n.back} aria-label={t("nav.backAria")}>
            &lt;<span className={n.backLabel}> {t("nav.back")}</span>
          </Link>
        </>
      }
      title={<h1 className={`${n.areaTitle} ${strip}`}>{name}</h1>}
      account={account}
    />
  );
}
