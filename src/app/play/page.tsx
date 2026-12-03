import type { Metadata } from "next";

import { SinglePlayerScreen } from "@/components/SingleArea";
import { siteCopy } from "@/config/site";
import { strings } from "@/i18n/strings";
import { indexedMetadata } from "@/lib/seo";

export const metadata: Metadata = indexedMetadata(
  siteCopy(),
  "/play",
  strings.nav.singleTitle,
);

/** Static like `/`: the session, the pack and the settings load in the browser. */
export default function PlayPage() {
  return <SinglePlayerScreen />;
}
