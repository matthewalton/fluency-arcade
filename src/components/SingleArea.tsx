"use client";

import { AccountCorner } from "./AccountCorner";
import { AreaBar } from "./AreaBar";
import { MinigameCards } from "./MinigameCards";
import { type SoloMenuProps, SoloScreen } from "./SoloScreen";

import n from "./nav.module.css";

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
        minigames={minigames}
        initialId={lastId}
        settings={settings}
        onPlay={play}
      />
    </div>
  );
}

/** `/play`: the Single player area, swapped for a duel while one is played. */
export function SinglePlayerScreen() {
  return <SoloScreen menu={(props) => <SingleArea {...props} />} />;
}
