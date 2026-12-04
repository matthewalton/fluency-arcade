import Link from "next/link";

import { strings } from "@/i18n/strings";

import n from "../../components/nav.module.css";

const s = strings.legal;

/** The quiet Privacy, Terms and Credits links at the foot of the hub and the language step. */
export function LegalLinks() {
  return (
    <nav className={n.legalLinks} aria-label={s.linksLabel}>
      <Link href="/privacy">{s.privacyLink}</Link>
      <Link href="/terms">{s.termsLink}</Link>
      <Link href="/credits">{s.creditsLink}</Link>
    </nav>
  );
}
