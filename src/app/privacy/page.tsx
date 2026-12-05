import type { Metadata } from "next";
import { Suspense } from "react";

import { InScreen } from "@/components/InScreen";
import { AreaFallback } from "@/components/ScreenFallbacks";
import { siteCopy } from "@/config/site";
import { LegalScreen } from "@/features/legal/LegalScreen";
import { AccountDataSection } from "@/features/legal/privacy/AccountDataSection";
import { ChangesSection } from "@/features/legal/privacy/ChangesSection";
import { ChildrenSection } from "@/features/legal/privacy/ChildrenSection";
import { CookiesSection } from "@/features/legal/privacy/CookiesSection";
import { GoogleDataSection } from "@/features/legal/privacy/GoogleDataSection";
import { GuestSection } from "@/features/legal/privacy/GuestSection";
import { LawfulBasisSection } from "@/features/legal/privacy/LawfulBasisSection";
import { OperatorSection } from "@/features/legal/privacy/OperatorSection";
import { ProcessorsSection } from "@/features/legal/privacy/ProcessorsSection";
import { RetentionSection } from "@/features/legal/privacy/RetentionSection";
import { RightsSection } from "@/features/legal/privacy/RightsSection";
import { getShellTranslations } from "@/i18n/shellTranslations";
import { indexedMetadata } from "@/lib/seo";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getShellTranslations();

  return indexedMetadata(await siteCopy(), "/privacy", t("legal.privacyTitle"));
}

/**
 * The Privacy Policy, one component per section. Every claim in them is
 * checked against what the app keeps (`src/server/schema.ts`, the browser's
 * storage and the services it calls), so change them with it. Long prose, so
 * it lives in `src/components/privacy/` rather than in the interface text (`src/i18n/`).
 */
export default function PrivacyPage() {
  return (
    <Suspense fallback={<AreaFallback screen="privacy" outsidePack />}>
      <InScreen outsidePack>
        <LegalScreen screen="privacy" updated="4 December 2026">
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
      </InScreen>
    </Suspense>
  );
}
