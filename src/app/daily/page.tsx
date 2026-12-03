import type { Metadata } from "next";
import { Suspense } from "react";

import { DailyScreen } from "@/components/DailyScreen";
import { InChosenPack } from "@/components/InChosenPack";
import { PageSkeleton } from "@/components/PageSkeleton";
import { strings } from "@/i18n/strings";

/** Accounts only, so it is not indexed. */
export const metadata: Metadata = {
  title: strings.daily.title,
  robots: { index: false },
};

/** The shell is static; the screen streams in once the chosen pack is read (ADR 0011). */
export default function DailyPage() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <InChosenPack>
        <DailyScreen />
      </InChosenPack>
    </Suspense>
  );
}
