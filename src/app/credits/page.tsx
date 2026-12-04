import type { Metadata } from "next";
import { Suspense } from "react";

import { InScreen } from "@/components/InScreen";
import { Template } from "@/components/LangSpan";
import { AreaFallback } from "@/components/ScreenFallbacks";
import { FONT_CREDITS } from "@/config/credits";
import { GAME_NAME } from "@/config/game";
import { siteCopy } from "@/config/site";
import { libraryCredits } from "@/features/legal/credits";
import { LegalScreen } from "@/features/legal/LegalScreen";
import { fill } from "@/i18n/fill";
import { defaultStrings } from "@/i18n/interfaceText";
import { indexedMetadata } from "@/lib/seo";
import { listPacks } from "@/packs";

import n from "@/components/nav.module.css";

const s = defaultStrings.legal;

export const metadata: Metadata = indexedMetadata(
  siteCopy(),
  "/credits",
  s.creditsTitle,
);

/**
 * The Credits: every pack's sources from the registry, the runtime
 * libraries read from `package.json` at build time, and the fonts. Rendered
 * on the server, so the credits are in the HTML.
 */
export default function CreditsPage() {
  return (
    <Suspense fallback={<AreaFallback screen="credits" />}>
      <InScreen outsidePack>
        <LegalScreen screen="credits">
          <p>{fill(s.creditsThanks, { game: GAME_NAME })}</p>

          <h2>{s.creditsPacks}</h2>
          {listPacks().map((pack) => (
            <section key={pack.id}>
              <h3>{pack.target.name}</h3>
              <ul>
                {(pack.credits ?? []).map((c) => (
                  <li key={c.url}>
                    <Template
                      text={s.creditSource}
                      values={{
                        author: c.author,
                        name: <a href={c.url}>{c.name}</a>,
                        licence: c.licence,
                      }}
                    />
                    <span className={n.creditUsage}>{c.usage}</span>
                  </li>
                ))}
              </ul>
            </section>
          ))}

          <h2>{s.creditsLibraries}</h2>
          <ul>
            {libraryCredits(process.cwd()).map((lib) => (
              <li key={lib.name}>
                <Template
                  text={s.creditItem}
                  values={{
                    name: lib.url ? <a href={lib.url}>{lib.name}</a> : lib.name,
                    licence: lib.licence,
                  }}
                />
              </li>
            ))}
          </ul>

          <h2>{s.creditsFonts}</h2>
          <ul>
            {FONT_CREDITS.map((font) => (
              <li key={font.family}>
                <Template
                  text={s.creditItem}
                  values={{
                    name: <a href={font.url}>{font.family}</a>,
                    licence: font.licence,
                  }}
                />
              </li>
            ))}
          </ul>
        </LegalScreen>
      </InScreen>
    </Suspense>
  );
}
