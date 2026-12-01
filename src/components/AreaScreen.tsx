"use client";

import type { ReactNode } from "react";
import { AreaBar, type BarScreen } from "./AreaBar";
import { MenuScreen, type AreaProps } from "./MenuScreen";
import n from "./nav.module.css";

/**
 * A screen under the shared top bar that plays no solo duel (the Versus and
 * Study areas, the Wordbook): the top bar over its contents. The Wordbook's
 * frame is narrower on a desktop.
 */
export function AreaScreen({ screen, children }: { screen: BarScreen; children: (props: AreaProps) => ReactNode }) {
  return (
    <MenuScreen
      frameClassName={screen === "wordbook" ? n.wordbookFrame : undefined}
      bar={({ pack, account, openSignIn }) => (
        <AreaBar screen={screen} pack={pack} account={account} onOpenSignIn={openSignIn} />
      )}
    >
      {children}
    </MenuScreen>
  );
}
