import Link from "next/link";
import { getTranslations } from "next-intl/server";

import type { InterfaceLang } from "@/i18n/interfaceLang";
import { getShellTranslations } from "@/i18n/shellTranslations";

import n from "../../components/nav.module.css";

/**
 * The quiet Privacy, Terms and Credits links at the foot of the hub and the
 * language step. A server component, so its text is read on the server: a
 * client screen gets it as a prop. `shell` is for the static shell, which is
 * in the default interface language; `lang` names another, as the language
 * step's player language.
 */
export async function LegalLinks({
  shell = false,
  lang,
}: {
  shell?: boolean;
  lang?: InterfaceLang;
}) {
  const t =
    lang != null
      ? await getTranslations({ locale: lang })
      : shell
        ? await getShellTranslations()
        : await getTranslations();

  return (
    <nav className={n.legalLinks} aria-label={t("legal.linksLabel")}>
      <Link href="/privacy">{t("legal.privacyLink")}</Link>
      <Link href="/terms">{t("legal.termsLink")}</Link>
      <Link href="/credits">{t("legal.creditsLink")}</Link>
    </nav>
  );
}
