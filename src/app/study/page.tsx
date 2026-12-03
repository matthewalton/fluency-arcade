import type { Metadata } from "next";

import { StudyAreaScreen } from "@/components/StudyArea";
import { siteCopy } from "@/config/site";
import { strings } from "@/i18n/strings";
import { indexedMetadata } from "@/lib/seo";

export const metadata: Metadata = indexedMetadata(
  siteCopy(),
  "/study",
  strings.studyArea.title,
);

/** Static like `/`: the session, the pack and the wordbook load in the browser. */
export default function StudyPage() {
  return <StudyAreaScreen />;
}
