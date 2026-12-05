import type { BestRuns } from "@/features/gauntlet/server/gauntletRuns";

import { MenuAccountCorner } from "../account/AccountCorner";
import { AreaBar } from "../hub/AreaBar";
import { SoloMenuCards } from "./SoloMenuCards";
import { SoloScreen } from "./SoloScreen";

import n from "../../components/nav.module.css";

/**
 * `/play`: the Single player area (board LayoutSet): BACK to the hub, the
 * yellow title strip, and the minigame cards with their settings and how-to
 * panel; Escape goes back too. It is swapped for a duel or a Gauntlet run
 * while one is played. `bestRuns` is the account's best Gauntlet run per
 * mode; null for a guest.
 */
export function SinglePlayerScreen({
  bestRuns,
}: {
  bestRuns: BestRuns | null;
}) {
  return (
    <SoloScreen
      bestRuns={bestRuns}
      menu={
        <div className={n.screen}>
          <AreaBar screen="single" account={<MenuAccountCorner />} />
          <SoloMenuCards />
        </div>
      }
    />
  );
}
