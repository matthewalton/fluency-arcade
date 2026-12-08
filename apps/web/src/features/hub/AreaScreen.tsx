import type { ReactNode } from "react";

import { MenuScreen } from "../../components/MenuScreen";
import { MenuAccountCorner } from "../account/AccountCorner";
import { AreaBar, type BarScreen } from "./AreaBar";

import n from "../../components/nav.module.css";

/**
 * A screen under the shared top bar that plays no solo duel (the Versus
 * area, the leaderboards, the Wordbook): the top bar over `children`, whose
 * client parts read the pack and the account with `useMenuScreen`. The
 * Wordbook's frame, and its Progress page's, is narrower on a desktop.
 */
export function AreaScreen({
  screen,
  children,
}: {
  screen: BarScreen;
  children: ReactNode;
}) {
  return (
    <MenuScreen
      frameClassName={
        screen === "wordbook" || screen === "progress"
          ? n.wordbookFrame
          : undefined
      }
    >
      <AreaBar screen={screen} account={<MenuAccountCorner />} />
      {children}
    </MenuScreen>
  );
}
