"use client";

import { useState } from "react";

import {
  canPickRandom,
  type GamePick,
  type Picked,
  pressPick,
} from "@/game/gameCards";
import type { VersusMinigameId } from "@/game/minigames/ids";
import { canDeal, shownTicks } from "@/game/versusRounds";
import { strings } from "@/i18n/strings";
import { useRandomGames } from "@/lib/randomGames";
import { useSoloSettings } from "@/lib/soloSettings";
import { useRoomActions } from "@/lib/useRoomActions";

import { AreaScreen } from "./AreaScreen";
import { GameCards } from "./GameCards";
import type { MenuProps } from "./MenuScreen";
import { VersusCreatePanel } from "./VersusCreatePanel";
import { VersusJoin } from "./VersusJoin";
import { VersusRecordPanel } from "./VersusRecordPanel";
import type { SlotRecord } from "./VersusRecordSlot";

import ar from "./area.module.css";
import g from "./versusPick.module.css";

/** `/versus`: the Versus area. `record`: the account's versus record, read with the page. */
export function VersusAreaScreen({ record }: { record: SlotRecord }) {
  return (
    <AreaScreen screen="versus">
      {(props) => <VersusArea {...props} record={record} />}
    </AreaScreen>
  );
}

/**
 * The Versus area (round 37, VsPickD*): the game grid, and beside it the
 * settings panel that makes a room with the game, difficulty and direction
 * picked (the difficulty and direction are the Single player area's
 * remembered ones), or RANDOM with the games ticked on the grid (remembered
 * in this browser); under the panel, JOIN by code and the versus record (for
 * a guest, a line and SIGN IN). A minigame with nothing to deal at that
 * difficulty is greyed.
 */
function VersusArea({
  pack,
  content,
  account,
  openSignIn,
  record,
}: MenuProps & { record: SlotRecord }) {
  const settings = useSoloSettings();
  const { direction, difficulty } = settings;
  const { remembered, remember } = useRandomGames();
  // The game picked last stays picked under RANDOM, for when RANDOM is pressed again.
  const [picked, setPicked] = useState<Picked>({
    game: "word-strike",
    random: false,
  });

  // Until the pack's words and gaps have loaded, every minigame is taken to be dealable.
  const dealable = (m: VersusMinigameId) =>
    !content || canDeal(content, { minigame: m, direction, difficulty });
  // Word Strike always has words at every difficulty.
  const game = dealable(picked.game) ? picked.game : "word-strike";
  const random = picked.random && canPickRandom(dealable);
  const ticked = shownTicks(content, { direction, difficulty }, remembered);
  const { busy, error, clearError, create, join } = useRoomActions({
    pack,
    // RANDOM's game is drawn by the server; Word Strike stands in for it here.
    minigame: random ? "word-strike" : game,
    random: random ? ticked : null,
    direction,
    difficulty,
  });

  return (
    <main className={g.area}>
      <section className={g.games} aria-labelledby="versus-game">
        <h2 id="versus-game" className={g.gamesTitle}>
          {strings.versus.game}
        </h2>
        <div className={g.scroll}>
          <GameCards
            value={random ? "random" : game}
            ticked={ticked}
            dealable={dealable}
            onPick={(p: GamePick) => {
              setPicked(pressPick({ game, random }, p));
            }}
            onTick={(t) => {
              remember(t, dealable);
            }}
          />
        </div>
      </section>

      <div className={g.side}>
        <VersusCreatePanel
          pack={pack}
          settings={settings}
          showDirection={
            random ? ticked.includes("word-strike") : game === "word-strike"
          }
          busy={busy}
          create={create}
        />

        <VersusJoin busy={busy} join={join} clearError={clearError} />

        {error && (
          <p className={ar.error} role="alert">
            {error}
          </p>
        )}

        <VersusRecordPanel
          account={account}
          openSignIn={openSignIn}
          record={record}
        />
      </div>
    </main>
  );
}
