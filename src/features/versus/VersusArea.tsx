"use client";

import { useTranslations } from "next-intl";
import { useState } from "react";

import { BOTS } from "@/config/game";
import { useBotChoice } from "@/features/bot/botChoice";
import { botSearch, isBotMinigame } from "@/features/bot/botGame";
import { useSoloSettings } from "@/features/single-player/soloSettings";
import { useSpeaks } from "@/features/sound/useVoices";
import { useRandomGames } from "@/features/versus/randomGames";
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

import { useMenuScreen } from "../../components/MenuScreen";
import { BotPanel } from "../bot/BotPanel";
import { OpponentSwitch } from "../bot/OpponentSwitch";
import { GameCards } from "./GameCards";
import { VersusPlayerSide } from "./VersusPlayerSide";
import type { SlotRecord } from "./VersusRecordSlot";

import g from "./versusPick.module.css";

/**
 * The Versus area (round 37, VsPickD*; round 43, CpuB*): the game grid, and
 * beside it PLAYER | BOT over the settings panel. PLAYER makes a room with
 * the game, difficulty and direction picked (the difficulty and direction
 * are the Single player area's remembered ones), or RANDOM with the games
 * ticked on the grid (remembered in this browser), with JOIN and the versus
 * record under it. BOT plays a bot game instead: the bot's level is the
 * difficulty, and only the one-answer games can be picked. A minigame with
 * nothing to deal is greyed. `record`: the account's versus record, read with the page.
 */
export function VersusArea({ record }: { record: SlotRecord }) {
  const t = useTranslations();

  const { pack, content } = useMenuScreen();
  const settings = useSoloSettings();
  const { direction, setDirection } = settings;
  const raceText = raceTextSetting.useValue();
  const { remembered, remember } = useRandomGames();
  const { opponent, setOpponent, bot, setBot } = useBotChoice();
  const vsBot = opponent === "bot";
  // The game picked last stays picked under RANDOM, for when RANDOM is pressed again.
  const [picked, setPicked] = useState<Picked>({
    game: "word-strike",
    random: false,
  });

  const speaks = useSpeaks(pack.meta.target.code);
  const difficulty = vsBot ? BOTS[bot].difficulty : settings.difficulty;
  const dealsHere = dealableHere(
    content,
    { direction, difficulty, raceText },
    speaks,
  );
  // Matching pairs and Typing race against bots are #445: greyed in BOT mode.
  const dealable = (m: VersusMinigameId) =>
    dealsHere(m) && (!vsBot || isBotMinigame(m));
  // Word Strike always has words at every difficulty.
  const game = dealable(picked.game) ? picked.game : "word-strike";
  const random = picked.random && canPickRandom(dealable);
  const ticked = shownTicks(dealable, remembered);
  // Whether the match may play this game: it is picked, or ticked under RANDOM.
  const plays = (m: VersusMinigameId) =>
    random ? ticked.includes(m) : game === m;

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
        <OpponentSwitch value={opponent} onChange={setOpponent} />
        {vsBot && isBotMinigame(game) ? (
          <BotPanel
            pack={pack}
            bot={bot}
            onBot={setBot}
            direction={direction}
            onDirection={setDirection}
            showDirection={plays("word-strike")}
            href={`/versus/bot?${botSearch({
              bot,
              game,
              random: random ? ticked.filter(isBotMinigame) : null,
              direction,
            })}`}
          />
        ) : (
          <VersusPlayerSide
            record={record}
            settings={settings}
            raceText={raceText}
            game={game}
            random={random ? ticked : null}
            plays={plays}
          />
        )}
      </div>
    </main>
  );
}
