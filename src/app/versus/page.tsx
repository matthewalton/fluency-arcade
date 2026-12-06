import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { Suspense } from "react";

import { ScreenProvider } from "@/components/ScreenAccount";
import { AreaFallback } from "@/components/ScreenFallbacks";
import { AreaScreen } from "@/features/hub/AreaScreen";
import { loadVersusSlot } from "@/features/versus/server/data/versusRecord";
import { VersusArea } from "@/features/versus/VersusArea";
import { VersusSkeleton } from "@/features/versus/VersusSkeleton";
import { loadScreen } from "@/server/data/screen";

/** Accounts only, so it is not indexed. */
export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations();

  return {
    title: t("versusArea.title"),
    robots: { index: false },
  };
}

/** The shell is static; the screen streams in once the chosen pack and the account are read (ADR 0011). */
export default function VersusPage() {
  return (
    <Suspense
      fallback={
        <AreaFallback screen="versus">
          <VersusSkeleton />
        </AreaFallback>
      }
    >
      <Area />
    </Suspense>
  );
}

/** The Versus area, with the account's versus record read alongside the account. Accounts only: a guest goes back to the hub. */
async function Area() {
  const [screen, record] = await Promise.all([loadScreen(), loadVersusSlot()]);

  if (!screen.account.user) {
    redirect("/");
  }

  return (
    <ScreenProvider {...screen}>
      <AreaScreen screen="versus">
        <VersusArea record={record} />
      </AreaScreen>
    </ScreenProvider>
  );
}
