import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { Suspense } from "react";

import { ScreenProvider } from "@/components/ScreenAccount";
import { AreaFallback } from "@/components/ScreenFallbacks";
import { ArenaSearchScreen } from "@/features/arena/ArenaSearchScreen";
import { AreaScreen } from "@/features/hub/AreaScreen";
import { shownPackId } from "@/features/language/packCookie";
import { loadScreen } from "@/server/data/screen";

import n from "@/components/nav.module.css";

/** Accounts only, so it is not indexed. */
export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations();

  return {
    title: t("arena.title"),
    robots: { index: false },
  };
}

/**
 * The shell is static; the search starts once the chosen pack and the account
 * are read. The fallback holds an empty main landmark, so the page has one
 * while it loads.
 */
export default function ArenaPage() {
  return (
    <Suspense
      fallback={
        <AreaFallback screen="arena">
          <main className={n.hubMain} />
        </AreaFallback>
      }
    >
      <Area />
    </Suspense>
  );
}

/** FIND OPPONENT (#418): searching every pack for a rival near in rating. Accounts only: a guest goes back to the hub. */
async function Area() {
  const screen = await loadScreen();

  if (!screen.account.user) {
    redirect("/");
  }

  const packId = shownPackId(screen.packId);

  return (
    <ScreenProvider {...screen}>
      <AreaScreen screen="arena">
        <ArenaSearchScreen key={packId} packId={packId} />
      </AreaScreen>
    </ScreenProvider>
  );
}
