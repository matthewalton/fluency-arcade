import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";

import { DailyScreen } from "@/components/DailyScreen";
import { PageSkeleton } from "@/components/PageSkeleton";
import { ScreenProvider } from "@/components/ScreenAccount";
import { strings } from "@/i18n/strings";
import { shownPackId } from "@/lib/packCookie";
import { hasDailySet } from "@/server/chosenPack";
import { loadDailyStatus } from "@/server/data/daily";
import { loadScreen } from "@/server/data/screen";

/** Accounts only, so it is not indexed. */
export const metadata: Metadata = {
  title: strings.daily.title,
  robots: { index: false },
};

/** The shell is static; the screen streams in once the chosen pack and the account are read (ADR 0011). */
export default function DailyPage() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <Daily />
    </Suspense>
  );
}

/**
 * Only an account that hasn't completed today's challenge stays; a guest, a
 * finished account, or a pack with no set today goes back to the hub.
 */
async function Daily() {
  const screen = await loadScreen();
  const { user } = screen.account;

  if (!user) {
    redirect("/");
  }

  const packId = shownPackId(screen.packId);
  const status = await loadDailyStatus(user.id, packId);

  if (status.doneToday || !(await hasDailySet(packId, status.day))) {
    redirect("/");
  }

  return (
    <ScreenProvider {...screen}>
      <DailyScreen day={status.day} />
    </ScreenProvider>
  );
}
