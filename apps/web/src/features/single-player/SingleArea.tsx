import type { BestRuns } from "@fluency-arcade/core/features/gauntlet/bestRuns";
import type { MissedLists } from "@fluency-arcade/core/features/study/missedLists";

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
 * mode and `missed` its missed items, which a practice duel deals; both null
 * for a guest.
 */
export function SinglePlayerScreen({
  bestRuns,
  missed,
}: {
  bestRuns: BestRuns | null;
  missed: MissedLists | null;
}) {
  return (
    <SoloScreen
      bestRuns={bestRuns}
      missed={missed}
      menu={
        <div className={n.screen}>
          <AreaBar screen="single" account={<MenuAccountCorner />} />
          <SoloMenuCards />
        </div>
      }
    />
  );
}
