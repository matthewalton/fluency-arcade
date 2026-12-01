"use client";

import type { ReactNode } from "react";
import { AreaBar, type Area } from "./AreaBar";
import { MenuScreen, type AreaProps } from "./MenuScreen";

/** An area screen that plays no solo duel (Versus, Study): the area's top bar over its contents. */
export function AreaScreen({ area, children }: { area: Area; children: (props: AreaProps) => ReactNode }) {
  return (
    <MenuScreen
      bar={({ pack, account, openSignIn }) => (
        <AreaBar area={area} pack={pack} account={account} onOpenSignIn={openSignIn} />
      )}
    >
      {children}
    </MenuScreen>
  );
}
