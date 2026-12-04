"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import type { ReactNode } from "react";

import { strings } from "@/i18n/strings";
import { useEscape } from "@/lib/useEscape";

import { TopBar } from "../../components/TopBar";

import n from "../../components/nav.module.css";

const s = strings.nav;

type Area = "single" | "versus" | "study";
/** A screen under the shared top bar: an area, the Wordbook, which sits under the Study area, the leaderboards, or a legal page (Credits among them). */
export type BarScreen =
  Area | "wordbook" | "leaderboard" | "privacy" | "terms" | "credits";

const SCREENS = {
  single: { name: s.single, strip: n.areaSingle, back: "/" },
  versus: { name: s.versus, strip: n.areaVersus, back: "/" },
  study: { name: s.study, strip: n.areaStudy, back: "/" },
  wordbook: {
    name: strings.wordbook.title,
    strip: n.areaStudy,
    back: "/study",
  },
  leaderboard: { name: s.leaderboard, strip: n.areaLeaderboard, back: "/" },
  privacy: {
    name: strings.legal.privacyTitle.toUpperCase(),
    strip: n.areaLegal,
    back: "/",
  },
  terms: {
    name: strings.legal.termsTitle.toUpperCase(),
    strip: n.areaLegal,
    back: "/",
  },
  credits: {
    name: strings.legal.creditsTitle.toUpperCase(),
    strip: n.areaLegal,
    back: "/",
  },
} as const satisfies Record<
  BarScreen,
  { name: string; strip: string | undefined; back: string }
>;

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
  const router = useRouter();
  const { name, strip, back } = SCREENS[screen];

  useEscape(() => router.push(back));

  return (
    <TopBar
      lead={
        <Link href={back} className={n.back} aria-label={s.backAria}>
          &lt;<span className={n.backLabel}> {s.back}</span>
        </Link>
      }
      title={<h1 className={`${n.areaTitle} ${strip}`}>{name}</h1>}
      account={account}
    />
  );
}
