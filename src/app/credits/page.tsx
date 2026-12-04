import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { Suspense } from "react";

import { InScreen } from "@/components/InScreen";
import { AreaFallback } from "@/components/ScreenFallbacks";
import { FONT_CREDITS } from "@/config/credits";
import { GAME_NAME } from "@/config/game";
import { siteCopy } from "@/config/site";
import { libraryCredits } from "@/features/legal/credits";
import { LegalScreen } from "@/features/legal/LegalScreen";
import { DEFAULT_INTERFACE_LANG } from "@/i18n/interfaceLang";
import { indexedMetadata } from "@/lib/seo";
import { listPacks } from "@/packs";

import n from "@/components/nav.module.css";

// A page outside a pack: in the default interface language, named so no cookie is read.
const legalText = () =>
  getTranslations({ locale: DEFAULT_INTERFACE_LANG, namespace: "legal" });

export async function generateMetadata(): Promise<Metadata> {
  const t = await legalText();

  return indexedMetadata(await siteCopy(), "/credits", t("creditsTitle"));
}

/**
 * The Credits: every pack's sources from the registry, the runtime
 * libraries read from `package.json` at build time, and the fonts. Rendered
 * on the server, so the credits are in the HTML.
 */
export default async function CreditsPage() {
  const t = await legalText();

  return (
    <Suspense fallback={<AreaFallback screen="credits" outsidePack />}>
      <InScreen outsidePack>
        <LegalScreen screen="credits">
          <p>{t("creditsThanks", { game: GAME_NAME })}</p>

          <h2>{t("creditsPacks")}</h2>
          {listPacks().map((pack) => (
            <section key={pack.id}>
              <h3>
                {pack.audience == null ? (
                  pack.target.name
                ) : (
                  <>
                    {pack.target.nativeName} (
                    <span lang={pack.base.code} dir={pack.base.dir}>
                      {pack.audience}
                    </span>
                    )
                  </>
                )}
              </h3>
              <ul>
                {(pack.credits ?? []).map((c) => (
                  <li key={c.url}>
                    {t.rich("creditSource", {
                      author: c.author,
                      name: c.name,
                      licence: c.licence,
                      link: (chunks) => <a href={c.url}>{chunks}</a>,
                    })}
                    <span className={n.creditUsage}>{c.usage}</span>
                  </li>
                ))}
              </ul>
            </section>
          ))}

          <h2>{t("creditsLibraries")}</h2>
          <ul>
            {libraryCredits(process.cwd()).map((lib) => (
              <li key={lib.name}>
                {t.rich("creditItem", {
                  name: lib.name,
                  licence: lib.licence,
                  link: (chunks) =>
                    lib.url ? <a href={lib.url}>{chunks}</a> : chunks,
                })}
              </li>
            ))}
          </ul>

          <h2>{t("creditsFonts")}</h2>
          <ul>
            {FONT_CREDITS.map((font) => (
              <li key={font.family}>
                {t.rich("creditItem", {
                  name: font.family,
                  licence: font.licence,
                  link: (chunks) => <a href={font.url}>{chunks}</a>,
                })}
              </li>
            ))}
          </ul>
        </LegalScreen>
      </InScreen>
    </Suspense>
  );
}
