import { Brand } from "@/components/Brand";
import { shownPackId } from "@/features/language/packCookie";
import { readChosenPack } from "@/features/language/server/chosenPack";
import { readPlayerLang } from "@/features/language/server/playerLang";
import { LegalLinks } from "@/features/legal/LegalLinks";
import { DEFAULT_INTERFACE_LANG } from "@/i18n/interfaceLang";
import { InterfaceTextIn } from "@/i18n/InterfaceTextIn";
import { getPackShell, listPacksFor } from "@/packs";

import { ChosenPackProvider } from "./ChosenPack";
import { LanguageStep } from "./LanguageStep";

/**
 * The language step's Suspense hole (`/` on a first visit, `/language`): in
 * the **player language**, whatever the chosen pack, offering only the packs
 * taught from it (ADR 0022). Its words font is its first pack's, which
 * covers the player language's script.
 */
export async function PlayerLanguageStep({
  withBack = false,
}: {
  withBack?: boolean;
}) {
  const [packId, playerLang] = await Promise.all([
    readChosenPack(),
    readPlayerLang(),
  ]);
  const packs = listPacksFor(playerLang).map((p) => p.id);
  const step = (
    <LanguageStep
      packs={packs}
      withBack={withBack}
      brand={<Brand place="languageStep" />}
      legalLinks={<LegalLinks lang={playerLang} />}
    />
  );

  return (
    <ChosenPackProvider packId={packId}>
      {playerLang === DEFAULT_INTERFACE_LANG ? (
        step
      ) : (
        <InterfaceTextIn
          lang={playerLang}
          pack={getPackShell(packs.at(0) ?? shownPackId(packId))}
        >
          {step}
        </InterfaceTextIn>
      )}
    </ChosenPackProvider>
  );
}
