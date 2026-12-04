"use client";

import Link from "next/link";

import { useStrings } from "@/i18n/StringsProvider";

import n from "../../components/nav.module.css";

/** The quiet Privacy, Terms and Credits links at the foot of the hub and the language step. */
export function LegalLinks() {
  const strings = useStrings();
  const s = strings.legal;

  return (
    <nav className={n.legalLinks} aria-label={s.linksLabel}>
      <Link href="/privacy">{s.privacyLink}</Link>
      <Link href="/terms">{s.termsLink}</Link>
      <Link href="/credits">{s.creditsLink}</Link>
    </nav>
  );
}
