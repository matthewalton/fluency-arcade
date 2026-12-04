"use client";

import { useTranslations } from "next-intl";
import { useState } from "react";

import { useSoloSettings } from "@/features/single-player/soloSettings";
import { useSpeaks } from "@/features/sound/useVoices";
import { useRandomGames } from "@/features/versus/randomGames";
import { useRoomActions } from "@/features/versus/useRoomActions";
import { shownTicks } from "@/features/versus/versusRounds";
import {
  canPickRandom,
  dealableHere,
  type GamePick,
  type Picked,
  pressPick,
} from "@/game/gameCards";
import type { VersusMinigameId } from "@/game/minigames/shared/ids";
import { raceTextSetting } from "@/game/minigames/typing-race/raceTextSetting";

import type { MenuProps } from "../../components/MenuScreen";
import { AreaScreen } from "../hub/AreaScreen";
import { GameCards } from "./GameCards";
import { VersusCreatePanel } from "./VersusCreatePanel";
import { VersusJoin } from "./VersusJoin";
import { VersusRecordPanel } from "./VersusRecordPanel";
import type { SlotRecord } from "./VersusRecordSlot";

import ar from "../../components/area.module.css";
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
  const t = useTranslations();

  const settings = useSoloSettings();
  const { direction, difficulty } = settings;
  const raceText = raceTextSetting.useValue();
  const { remembered, remember } = useRandomGames();
  // The game picked last stays picked under RANDOM, for when RANDOM is pressed again.
  const [picked, setPicked] = useState<Picked>({
    game: "word-strike",
    random: false,
  });

  const speaks = useSpeaks(pack.meta.target.code);
  const roomSettings = { direction, difficulty, raceText };
  const dealable = dealableHere(content, roomSettings, speaks);
  // Word Strike always has words at every difficulty.
  const game = dealable(picked.game) ? picked.game : "word-strike";
  const random = picked.random && canPickRandom(dealable);
  const ticked = shownTicks(dealable, remembered);
  // Whether the room may play this game: it is picked, or ticked under RANDOM.
  const plays = (m: VersusMinigameId) =>
    random ? ticked.includes(m) : game === m;
  const { busy, error, clearError, find, create, join } = useRoomActions({
    pack,
    // RANDOM's game is drawn by the server; Word Strike stands in for it here.
    minigame: random ? "word-strike" : game,
    random: random ? ticked : null,
    ...roomSettings,
  });

  return (
    <main className={g.area}>
      <section className={g.games} aria-labelledby="versus-game">
        <h2 id="versus-game" className={g.gamesTitle}>
          {t("versus.game")}
        </h2>
        <div className={g.scroll}>
          <GameCards
            value={random ? "random" : game}
            ticked={ticked}
            dealable={dealable}
            speaks={speaks}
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
          showDirection={plays("word-strike")}
          raceText={raceText}
          showRaceText={plays("typing-race")}
          busy={busy}
          find={find}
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
