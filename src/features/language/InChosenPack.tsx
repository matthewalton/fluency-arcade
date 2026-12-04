import type { ReactNode } from "react";

import {
  readChosenPack,
  readInterfaceLang,
} from "@/features/language/server/chosenPack";
import { DEFAULT_INTERFACE_LANG } from "@/i18n/interfaceLang";
import { StringsProvider } from "@/i18n/StringsProvider";

import { ChosenPackProvider } from "./ChosenPack";

/**
 * A page's Suspense hole: reads the `wd-pack` cookie and renders `children`
 * in that pack, with the interface in its base language. `outsidePack` pages
 * (error pages) keep the default interface language whatever the pack.
 */
export async function InChosenPack({
  outsidePack = false,
  children,
}: {
  outsidePack?: boolean;
  children: ReactNode;
}) {
  const [packId, lang] = await Promise.all([
    readChosenPack(),
    readInterfaceLang(),
  ]);

  return (
    <ChosenPackProvider packId={packId}>
      <StringsProvider lang={outsidePack ? DEFAULT_INTERFACE_LANG : lang}>
        {children}
      </StringsProvider>
    </ChosenPackProvider>
  );
}
