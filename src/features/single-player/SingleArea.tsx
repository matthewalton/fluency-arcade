"use client";

import type { BestRuns } from "@/features/gauntlet/server/gauntletRuns";

import { AccountCorner } from "../account/AccountCorner";
import { AreaBar } from "../hub/AreaBar";
import { MinigameCards } from "./MinigameCards";
import { soloCards } from "./soloCards";
import { type SoloMenuProps, SoloScreen } from "./SoloScreen";

import n from "../../components/nav.module.css";

/**
 * The Single player area at `/play` (board LayoutSet): BACK to the hub, the
 * yellow title strip, and the minigame cards with their settings and how-to
 * panel. Escape goes back too.
 */
function SingleArea({
  pack,
  content,
  minigames,
  account,
  settings,
  lastId,
  play,
  openSignIn,
}: SoloMenuProps) {
  return (
    <div className={n.screen}>
      <AreaBar
        screen="single"
        account={
          <AccountCorner
            account={account}
            packId={pack.meta.id}
            onOpenSignIn={openSignIn}
          />
        }
      />
      {/* Keyed by the last minigame too, so a hub tip that opens a card starts the cards there. */}
      <MinigameCards
        key={`${pack.meta.id}:${lastId}`}
        pack={pack}
        content={content}
        cards={soloCards(minigames)}
        initialId={lastId}
        settings={settings}
        onPlay={play}
      />
    </div>
  );
}

/**
 * `/play`: the Single player area, swapped for a duel or a Gauntlet run while
 * one is played. `bestRuns` is the account's best Gauntlet run per mode; null
 * for a guest.
 */
export function SinglePlayerScreen({
  bestRuns,
}: {
  bestRuns: BestRuns | null;
}) {
  return (
    <SoloScreen
      bestRuns={bestRuns}
      menu={(props) => <SingleArea {...props} />}
    />
  );
}
