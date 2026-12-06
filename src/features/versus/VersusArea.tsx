"use client";

import { useTranslations } from "next-intl";

import { useSoloSettings } from "@/features/single-player/soloSettings";
import { useRoomActions } from "@/features/versus/useRoomActions";
import { raceTextSetting } from "@/game/minigames/typing-race/raceTextSetting";

import { useMenuScreen } from "../../components/MenuScreen";
import { GameCards } from "./GameCards";
import { useVersusPick } from "./useVersusPick";
import { VersusPlayerSide } from "./VersusPlayerSide";
import type { SlotRecord } from "./VersusRecordSlot";

import g from "./versusPick.module.css";

/**
 * The Versus area (round 37, VsPickD*): the game grid, and beside it the
 * settings panel that makes a room with the game, difficulty and direction
 * picked (the difficulty and direction are the Single player area's
 * remembered ones), or RANDOM with the games ticked on the grid (remembered
 * in this browser), with JOIN and the versus record under it. A minigame
 * with nothing to deal is greyed. `record`: the account's versus record, read with the page.
 */
export function VersusArea({ record }: { record: SlotRecord }) {
  const t = useTranslations();

  const { pack, content } = useMenuScreen();
  const settings = useSoloSettings();
  const { direction } = settings;
  const raceText = raceTextSetting.useValue();
  const { game, random, ticked, dealable, speaks, plays, pick, tick } =
    useVersusPick({
      pack,
      content,
      settings: {
        direction,
        difficulty: settings.difficulty,
        raceText,
      },
    });
  const room = useRoomActions({
    pack,
    // RANDOM's game is drawn by the server; Word Strike stands in for it here.
    minigame: random ? "word-strike" : game,
    random: random ? ticked : null,
    direction,
    difficulty: settings.difficulty,
    raceText,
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
            onPick={pick}
            onTick={tick}
          />
        </div>
      </section>

      <div className={g.side}>
        <VersusPlayerSide
          record={record}
          settings={settings}
          raceText={raceText}
          plays={plays}
          room={room}
        />
      </div>
    </main>
  );
}
