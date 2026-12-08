import type { Breakdown } from "@fluency-arcade/core/features/progress-page/breakdown";
import type { ProgressWindow } from "@fluency-arcade/core/features/progress-page/progressSeries";
import { getPackShell } from "@fluency-arcade/core/packs/index";
import type { PackShell } from "@fluency-arcade/core/packs/types";
import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { Suspense } from "react";

import { InScreen } from "@/components/InScreen";
import { AreaFallback } from "@/components/ScreenFallbacks";
import { shownPackId } from "@/features/language/packCookie";
import { readChosenPack } from "@/features/language/server/chosenPack";
import { BreakdownTable } from "@/features/progress-page/BreakdownTable";
import { ProgressFailed } from "@/features/progress-page/ProgressFailed";
import { ProgressScreen } from "@/features/progress-page/ProgressScreen";
import {
  BreakdownSkeleton,
  ProgressSkeleton,
} from "@/features/progress-page/ProgressSkeleton";
import { readBy, readWindow } from "@/features/progress-page/progressUrl";
import { ProgressView } from "@/features/progress-page/ProgressView";
import {
  loadBreakdown,
  loadProgress,
} from "@/features/progress-page/server/data/progressPage";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations();

  return {
    title: t("progressPage.pageTitle"),
    // Account-only: kept out of search, but crawlable so the noindex is read.
    robots: { index: false },
  };
}

/**
 * The Progress page (#596): the shell is static, its top bar over the
 * page's skeleton; the top bar streams in once the chosen pack and the
 * account are read (ADR 0018), the window and breakdown the URL names with
 * it, and the charts and the breakdown table behind them, each in its own
 * hole, so the router caches and prefetches each by URL.
 */
export default function ProgressPage({
  searchParams,
}: PageProps<"/wordbook/progress">) {
  return (
    <Suspense
      fallback={
        <AreaFallback screen="progress">
          <ProgressSkeleton shell />
        </AreaFallback>
      }
    >
      <InScreen>
        <ProgressScreen>
          <Page searchParams={searchParams} />
        </ProgressScreen>
      </InScreen>
    </Suspense>
  );
}

async function Page({
  searchParams,
}: Pick<PageProps<"/wordbook/progress">, "searchParams">) {
  const params = await searchParams;
  const window = readWindow(params);
  const by = readBy(params);
  // Before a language is chosen the page, like the Wordbook, shows the default pack.
  const packId = shownPackId(await readChosenPack());
  const pack = getPackShell(packId);
  const language = pack.meta.target.name;

  return (
    <>
      {/* A new window shows its skeleton at once, not the last window's charts. */}
      <Suspense
        key={window}
        fallback={
          <ProgressSkeleton language={language} window={window} by={by} />
        }
      >
        <Charts packId={packId} language={language} window={window} by={by} />
      </Suspense>
      {/* A new breakdown or window shows the table's skeleton; the charts stay. */}
      <Suspense
        key={`${window}:${by}`}
        fallback={<BreakdownSkeleton window={window} by={by} pack={pack} />}
      >
        <Table packId={packId} pack={pack} window={window} by={by} />
      </Suspense>
    </>
  );
}

async function Charts({
  packId,
  language,
  window,
  by,
}: {
  packId: string;
  language: string;
  window: ProgressWindow;
  by: Breakdown;
}) {
  const progress = await readProgress(packId, window);

  if (progress === "failed") {
    return <ProgressFailed />;
  }

  // Null for a guest, who is asked to sign in instead.
  return (
    progress && (
      <ProgressView
        language={language}
        window={window}
        by={by}
        progress={progress}
      />
    )
  );
}

async function Table({
  packId,
  pack,
  window,
  by,
}: {
  packId: string;
  pack: PackShell;
  window: ProgressWindow;
  by: Breakdown;
}) {
  const rows = await readBreakdown(packId, window, by);

  // Null for a guest, who is asked to sign in instead.
  return (
    rows && <BreakdownTable window={window} by={by} pack={pack} rows={rows} />
  );
}

async function readBreakdown(...args: Parameters<typeof loadBreakdown>) {
  try {
    return await loadBreakdown(...args);
  } catch (error) {
    // The charts above show the load-failed line and RETRY; the cause goes to the server log.
    console.error(error);

    return null;
  }
}

async function readProgress(...args: Parameters<typeof loadProgress>) {
  try {
    return await loadProgress(...args);
  } catch (error) {
    // The page shows the load-failed line and RETRY; the cause goes to the server log.
    console.error(error);

    return "failed" as const;
  }
}
