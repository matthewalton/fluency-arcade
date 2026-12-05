import type { ReactNode } from "react";

import { PackInterfaceText } from "@/i18n/PackInterfaceText";
import { loadScreen } from "@/server/data/screen";

import { ScreenProvider } from "./ScreenAccount";

/**
 * A page's Suspense hole: reads the chosen pack and the player's account, and
 * renders `children` with them, the interface in the pack's base language.
 */
export async function InScreen({ children }: { children: ReactNode }) {
  const screen = await loadScreen();

  return (
    <ScreenProvider {...screen}>
      <PackInterfaceText>{children}</PackInterfaceText>
    </ScreenProvider>
  );
}
