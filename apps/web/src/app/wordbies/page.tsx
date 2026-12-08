import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { Suspense } from "react";

import { ScreenProvider } from "@/components/ScreenAccount";
import { WordbiesScreen } from "@/features/wordbies/WordbiesScreen";
import { WordbiesSkeleton } from "@/features/wordbies/WordbiesSkeleton";
import { loadScreen } from "@/server/data/screen";

import styles from "@/features/duel/game.module.css";

/** A run, like the daily duel: not indexed. */
export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations();

  return {
    title: t("wordbies.title"),
    robots: { index: false },
  };
}

/** The shell is static; the run streams in once the chosen pack and the account are read (ADR 0011). */
export default function WordbiesPage() {
  return (
    <Suspense fallback={<Fallback />}>
      <Run />
    </Suspense>
  );
}

/** The static shell's skeleton of the run. */
async function Fallback() {
  const t = await getTranslations();

  return (
    <div className={styles.page}>
      <WordbiesSkeleton t={t} />
    </div>
  );
}

/** A Wordbies run (#595): guests play too; only an account keeps its best and word history. */
async function Run() {
  const screen = await loadScreen();

  return (
    <ScreenProvider {...screen}>
      <WordbiesScreen />
    </ScreenProvider>
  );
}
