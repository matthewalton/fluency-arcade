import type { ReactNode } from "react";

import { readChosenPack } from "@/features/language/server/chosenPack";
import { PackInterfaceText } from "@/i18n/PackInterfaceText";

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
  const packId = await readChosenPack();

  return (
    <ChosenPackProvider packId={packId}>
      {outsidePack ? (
        children
      ) : (
        <PackInterfaceText>{children}</PackInterfaceText>
      )}
    </ChosenPackProvider>
  );
}
