import type { Metadata } from "next";

import { VersusAreaScreen } from "@/components/VersusArea";
import { siteCopy } from "@/config/site";
import { strings } from "@/i18n/strings";
import { indexedMetadata } from "@/lib/seo";

export const metadata: Metadata = indexedMetadata(
  siteCopy(),
  "/versus",
  strings.versusArea.title,
);

/** Static like `/`: the session, the pack and the settings load in the browser. */
export default function VersusPage() {
  return <VersusAreaScreen />;
}
