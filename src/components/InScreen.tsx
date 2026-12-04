import type { ReactNode } from "react";

import { PackInterfaceText } from "@/i18n/PackInterfaceText";
import { loadScreen } from "@/server/data/screen";

import { ScreenProvider } from "./ScreenAccount";

/**
 * A page's Suspense hole: reads the chosen pack and the player's account, and
 * renders `children` with them. `outsidePack` pages (privacy, terms, credits)
 * keep the default interface language whatever the pack.
 */
export async function InScreen({
  outsidePack = false,
  children,
}: {
  outsidePack?: boolean;
  children: ReactNode;
}) {
  const screen = await loadScreen();

  return (
    <ScreenProvider {...screen}>
      {outsidePack ? (
        children
      ) : (
        <PackInterfaceText>{children}</PackInterfaceText>
      )}
    </ScreenProvider>
  );
}
