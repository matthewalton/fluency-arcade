"use client";

import type { ReactNode } from "react";

import { type MenuProps, MenuScreen } from "../../components/MenuScreen";
import { AccountCorner } from "../account/AccountCorner";
import { AreaBar, type BarScreen } from "./AreaBar";

import n from "../../components/nav.module.css";

/**
 * A screen under the shared top bar that plays no solo duel (the Versus and
 * Study areas, the Wordbook): the top bar over its contents. The Wordbook's
 * frame is narrower on a desktop.
 */
export function AreaScreen({
  screen,
  children,
}: {
  screen: BarScreen;
  children: (props: MenuProps) => ReactNode;
}) {
  return (
    <MenuScreen
      frameClassName={screen === "wordbook" ? n.wordbookFrame : undefined}
      bar={({ pack, account, openSignIn }) => (
        <AreaBar
          screen={screen}
          account={
            <AccountCorner
              account={account}
              packId={pack.meta.id}
              onOpenSignIn={openSignIn}
            />
          }
        />
      )}
    >
      {children}
    </MenuScreen>
  );
}
