"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import type { ReactNode } from "react";

import type { Translator } from "@/i18n/translator";
import { useEscape } from "@/lib/useEscape";

import { TopBar } from "../../components/TopBar";

import n from "../../components/nav.module.css";

type Area = "single" | "versus" | "study";
/** A screen under the shared top bar: an area, the Wordbook, which sits under the Study area, the leaderboards, or a legal page (Credits among them). */
export type BarScreen =
  Area | "wordbook" | "leaderboard" | "privacy" | "terms" | "credits";

/** Each screen's title, title strip colour and where BACK goes. */
function screens(t: Translator) {
  return {
    single: { name: t("nav.single"), strip: n.areaSingle, back: "/" },
    versus: { name: t("nav.versus"), strip: n.areaVersus, back: "/" },
    study: { name: t("nav.study"), strip: n.areaStudy, back: "/" },
    wordbook: {
      name: t("wordbook.title"),
      strip: n.areaStudy,
      back: "/study",
    },
    leaderboard: {
      name: t("nav.leaderboard"),
      strip: n.areaLeaderboard,
      back: "/",
    },
    privacy: {
      name: t("legal.privacyTitle").toUpperCase(),
      strip: n.areaLegal,
      back: "/",
    },
    terms: {
      name: t("legal.termsTitle").toUpperCase(),
      strip: n.areaLegal,
      back: "/",
    },
    credits: {
      name: t("legal.creditsTitle").toUpperCase(),
      strip: n.areaLegal,
      back: "/",
    },
  } as const satisfies Record<
    BarScreen,
    { name: string; strip: string | undefined; back: string }
  >;
}

/**
 * An area screen's top bar (board LayoutSet): BACK (`<` alone on a phone),
 * the screen's title strip in its colour beside it, the sound button and
 * the account. BACK goes to the hub, or to the Study area
 * from the Wordbook however it was opened. Escape goes back too, unless a
 * menu or dialog is open (it closes that instead) or the player is typing
 * (a room code, say).
 */
export function AreaBar({
  screen,
  account,
}: {
  screen: BarScreen;
  /** The `AccountCorner`; none in a page's fallback, before the account is read. */
  account?: ReactNode;
}) {
  const t = useTranslations();

  const router = useRouter();
  const { name, strip, back } = screens(t)[screen];

  useEscape(() => router.push(back));

  return (
    <TopBar
      lead={
        <Link href={back} className={n.back} aria-label={t("nav.backAria")}>
          &lt;<span className={n.backLabel}> {t("nav.back")}</span>
        </Link>
      }
      title={<h1 className={`${n.areaTitle} ${strip}`}>{name}</h1>}
      account={account}
    />
  );
}
