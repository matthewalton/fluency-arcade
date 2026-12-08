import Link from "next/link";
import { getTranslations } from "next-intl/server";
import type { ReactNode } from "react";

import type { Translator } from "@/i18n/translator";

import { EscapeBack } from "../../components/EscapeBack";
import { TopBar } from "../../components/TopBar";

import n from "../../components/nav.module.css";

type Area = "singlePlayer" | "single" | "versus" | "multiplayer" | "arena";
/** A screen under the shared top bar: an area or a doors page (`singlePlayer` is the Single player doors page, `single` the minigames area it opens), the Wordbook (the hub's Study card) and its Progress page, the leaderboards, the account page, or a legal page (Credits among them). */
export type BarScreen =
  | Area
  | "wordbook"
  | "progress"
  | "leaderboard"
  | "account"
  | "privacy"
  | "terms"
  | "credits";

/** Each screen's title and title strip colour. */
function screens(t: Translator) {
  return {
    singlePlayer: { name: t("nav.single"), strip: n.areaSingle },
    single: { name: t("nav.single"), strip: n.areaSingle },
    versus: { name: t("nav.versus"), strip: n.areaVersus },
    multiplayer: { name: t("nav.multiplayer"), strip: n.areaMultiplayer },
    arena: { name: t("nav.arena"), strip: n.areaMultiplayer },
    wordbook: { name: t("wordbook.title"), strip: n.areaStudy },
    progress: { name: t("progressPage.title"), strip: n.areaStudy },
    leaderboard: {
      name: t("nav.leaderboard"),
      strip: n.areaLeaderboard,
    },
    account: {
      name: t("account.page.title"),
      strip: `${n.areaLegal} ${n.areaTitleInline}`,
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
 * the account. BACK goes to the hub, or to the doors page that opens the
 * screen: Single player's for the minigames area, Multiplayer's for Versus
 * and Arena, the Wordbook for its Progress page. Escape goes back too, unless a
 * menu or dialog is open (it closes that instead) or the player is typing
 * (a room code, say).
 */
export async function AreaBar({
  screen,
  account,
}: {
  screen: BarScreen;
  /** The `AccountCorner`; undefined in a page's fallback, before the account is read; null on a page that reads no account. */
  account?: ReactNode;
}) {
  const t = await getTranslations();
  const { name, strip } = screens(t)[screen];
  const back =
    screen === "versus" || screen === "arena"
      ? "/multiplayer"
      : screen === "single"
        ? "/single-player"
        : screen === "progress"
          ? "/wordbook"
          : "/";

  return (
    <TopBar
      lead={
        <>
          <EscapeBack href={back} />
          <Link href={back} className={n.back} aria-label={t("nav.backAria")}>
            &lt;<span className={n.backLabel}> {t("nav.back")}</span>
          </Link>
        </>
      }
      title={<h1 className={`${n.areaTitle} ${strip}`}>{name}</h1>}
      account={account}
    />
  );
}
