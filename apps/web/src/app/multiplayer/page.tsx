import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { Suspense } from "react";

import { ScreenProvider } from "@/components/ScreenAccount";
import { AreaFallback } from "@/components/ScreenFallbacks";
import { loadArenaRating } from "@/features/arena/server/data/arenaRating";
import { AreaScreen } from "@/features/hub/AreaScreen";
import { shownPackId } from "@/features/language/packCookie";
import { MultiplayerDoors } from "@/features/multiplayer/MultiplayerDoors";
import { loadScreen } from "@/server/data/screen";

/** Accounts only, so it is not indexed. */
export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations();

  return {
    title: t("multiplayer.title"),
    robots: { index: false },
  };
}

/** The shell is static; the doors stream in with the account's Arena rating once the pack and the account are read (ADR 0011). */
export default function MultiplayerPage() {
  return (
    <Suspense
      fallback={
        <AreaFallback screen="multiplayer">
          <MultiplayerDoors />
        </AreaFallback>
      }
    >
      <Area />
    </Suspense>
  );
}

/** The Multiplayer page (#418): Versus and Arena. Accounts only: a guest goes back to the hub. */
async function Area() {
  const screen = await loadScreen();
  const { user } = screen.account;

  if (!user) {
    redirect("/");
  }

  const rating = await loadArenaRating(user.id, shownPackId(screen.packId));

  return (
    <ScreenProvider {...screen}>
      <AreaScreen screen="multiplayer">
        <MultiplayerDoors rating={rating} />
      </AreaScreen>
    </ScreenProvider>
  );
}
