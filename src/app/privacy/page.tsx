import type { Metadata } from "next";
import { Suspense } from "react";

import { InChosenPack } from "@/components/InChosenPack";
import { LegalScreen } from "@/components/LegalScreen";
import { AccountDataSection } from "@/components/privacy/AccountDataSection";
import { ChangesSection } from "@/components/privacy/ChangesSection";
import { ChildrenSection } from "@/components/privacy/ChildrenSection";
import { CookiesSection } from "@/components/privacy/CookiesSection";
import { GoogleDataSection } from "@/components/privacy/GoogleDataSection";
import { GuestSection } from "@/components/privacy/GuestSection";
import { LawfulBasisSection } from "@/components/privacy/LawfulBasisSection";
import { OperatorSection } from "@/components/privacy/OperatorSection";
import { ProcessorsSection } from "@/components/privacy/ProcessorsSection";
import { RetentionSection } from "@/components/privacy/RetentionSection";
import { RightsSection } from "@/components/privacy/RightsSection";
import { AreaFallback } from "@/components/ScreenFallbacks";
import { siteCopy } from "@/config/site";
import { strings } from "@/i18n/strings";
import { indexedMetadata } from "@/lib/seo";

export const metadata: Metadata = indexedMetadata(
  siteCopy(),
  "/privacy",
  strings.legal.privacyTitle,
);

/**
 * The Privacy Policy, one component per section. Every claim in them is
 * checked against what the app keeps (`src/server/schema.ts`, the browser's
 * storage and the services it calls), so change them with it. Long prose, so
 * it lives in `src/components/privacy/` rather than in `strings.ts`.
 */
export default function PrivacyPage() {
  return (
    <Suspense fallback={<AreaFallback screen="privacy" />}>
      <InChosenPack>
        <LegalScreen screen="privacy" updated="3 December 2026">
          <OperatorSection />
          <GuestSection />
          <AccountDataSection />
          <GoogleDataSection />
          <LawfulBasisSection />
          <ProcessorsSection />
          <CookiesSection />
          <RetentionSection />
          <RightsSection />
          <ChildrenSection />
          <ChangesSection />
        </LegalScreen>
      </InChosenPack>
    </Suspense>
  );
}
