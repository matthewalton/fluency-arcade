"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect } from "react";

import { strings } from "@/i18n/strings";
import type { Account } from "@/lib/useAccount";
import type { PackShell } from "@/packs/types";

import { TopBar } from "./TopBar";

import n from "./nav.module.css";

const s = strings.nav;

type Area = "single" | "versus" | "study";
/** A screen under the shared top bar: an area, the Wordbook, which sits under the Study area, or a legal page (Credits among them). */
export type BarScreen = Area | "wordbook" | "privacy" | "terms" | "credits";

const SCREENS = {
  single: { name: s.single, strip: n.areaSingle, back: "/" },
  versus: { name: s.versus, strip: n.areaVersus, back: "/" },
  study: { name: s.study, strip: n.areaStudy, back: "/" },
  wordbook: {
    name: strings.wordbook.title,
    strip: n.areaStudy,
    back: "/study",
  },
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
  pack,
  account,
  onOpenSignIn,
}: {
  screen: BarScreen;
  pack: PackShell;
  account: Account;
  onOpenSignIn: () => void;
}) {
  const router = useRouter();
  const { name, strip, back } = SCREENS[screen];

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape" || e.defaultPrevented) {
        return;
      }

      if (
        e.target instanceof Element &&
        e.target.closest(
          'input, textarea, select, [role="menu"], [role="dialog"]',
        )
      ) {
        return;
      }

      router.push(back);
    };

    window.addEventListener("keydown", onKey);

    return () => window.removeEventListener("keydown", onKey);
  }, [router, back]);

  return (
    <TopBar
      lead={
        <Link href={back} className={n.back} aria-label={s.backAria}>
          &lt;<span className={n.backLabel}> {s.back}</span>
        </Link>
      }
      title={<h1 className={`${n.areaTitle} ${strip}`}>{name}</h1>}
      pack={pack}
      account={account}
      onOpenSignIn={onOpenSignIn}
    />
  );
}
