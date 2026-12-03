import type { Metadata } from "next";

import { DailyScreen } from "@/components/DailyScreen";
import { strings } from "@/i18n/strings";

/** Accounts only, so it is not indexed. Static like `/`: the session and the pack load in the browser. */
export const metadata: Metadata = {
  title: strings.daily.title,
  robots: { index: false },
};

export default function DailyPage() {
  return <DailyScreen />;
}
