import Link from "next/link";
import { getTranslations } from "next-intl/server";

import n from "../../components/nav.module.css";

/**
 * The quiet Privacy, Terms and Credits links at the foot of the hub and the
 * language step. A server component, so its text is read on the server: a
 * client screen gets it as a prop.
 */
export async function LegalLinks() {
  const t = await getTranslations();

  return (
    <nav className={n.legalLinks} aria-label={t("legal.linksLabel")}>
      <Link href="/privacy">{t("legal.privacyLink")}</Link>
      <Link href="/terms">{t("legal.termsLink")}</Link>
      <Link href="/credits">{t("legal.creditsLink")}</Link>
    </nav>
  );
}
