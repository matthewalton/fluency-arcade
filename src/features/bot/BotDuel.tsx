"use client";

import { useTranslations } from "next-intl";

import { type BotId, BOTS } from "@/config/game";
import { versusBand } from "@/features/versus/versusBand";
import type { DuelState } from "@/game/duel";
import { getVersusMinigame } from "@/game/minigames";
import { modeName } from "@/i18n/translator";
import type { LanguagePack } from "@/packs/types";

import { NamePlate } from "../duel/NamePlate";
import { VersusBoard } from "../versus/VersusBoard";
import { VersusHud } from "../versus/VersusHud";
import { VersusModeBar } from "../versus/VersusModeBar";
import { BotBubble } from "./BotBubble";
import type { BotExpression } from "./botExpression";
import { BotFace } from "./BotFace";
import type { BotSetup } from "./botGame";
import { BotGameOver, BotOverBar } from "./BotGameOver";
import type { BotMoment } from "./botPlan";
import { useBotDuel } from "./useBotDuel";

import styles from "../duel/game.module.css";
import b from "./bot.module.css";

/** No shared Matching pairs board in a bot game (#445). */
const NO_BOARD = { mine: [], theirs: [], pips: 0 };

/** A bot game (ADR 0021): the versus duel screen, with the bot's face, bubble and answers in place of the other player's. */
export function BotDuel({
  pack,
  setup,
}: {
  pack: LanguagePack;
  setup: BotSetup;
}) {
  const t = useTranslations();

  const duel = useBotDuel(pack, setup);
  const { state, bot, match, youOut, botWrong } = duel;
  const { name } = BOTS[setup.bot];
  const lost = state.phase === "resolving" && state.outcome?.loser === "you";

  return (
    <main className={styles.screen}>
      {lost && (
        <div
          key={state.fxKey}
          className={styles.hurtFlash}
          aria-hidden="true"
        />
      )}
      <VersusModeBar code={null} />
      <div className={`${styles.board} ${lost ? styles.boardJolt : ""}`}>
        <NamePlate
          name={t("bots.plate", {
            rival: name,
            game: modeName(t, match.game).toUpperCase(),
          })}
        />
        <BotHud
          state={state}
          bot={setup.bot}
          face={duel.face}
          moment={state.phase === "playing" ? (bot?.moment ?? null) : null}
          wrong={botWrong}
        />
        <VersusBoard
          state={state}
          pack={pack}
          minigame={getVersusMinigame(match.game)}
          fuseLit={duel.fuseLit}
          locked={youOut}
          board={NO_BOARD}
          rivalName={name}
          band={versusBand(
            {
              phase: state.phase,
              outcome: state.outcome,
              out: youOut,
              rivalName: name,
              rivalMs: bot?.tookMs ?? undefined,
            },
            t,
          )}
          onSubmit={(answer) => {
            duel.onSubmit(answer);

            return Promise.resolve();
          }}
          onSpoken={duel.onSpoken}
          gameOverPanel={
            <BotGameOver state={state} bot={setup.bot} pack={pack} />
          }
          overBar={<BotOverBar playAgain={duel.playAgain} />}
        />
      </div>
    </main>
  );
}

/** The versus HUD with the bot's face before its name, MISSED once it answered wrong, and its bubble. */
function BotHud({
  state,
  bot,
  face,
  moment,
  wrong,
}: {
  state: DuelState;
  bot: BotId;
  face: BotExpression;
  moment: BotMoment | null;
  wrong: string | null;
}) {
  const t = useTranslations();

  const { name } = BOTS[bot];

  return (
    <VersusHud
      state={state}
      rivalName={name}
      rivalFace={<BotFace bot={bot} expression={face} className={b.hudFace} />}
      rivalTag={
        wrong != null && <span className={b.missed}>{t("bots.missed")}</span>
      }
      rivalBubble={
        <BotBubble
          name={name}
          moment={moment}
          wrong={wrong}
          lang={state.round.answerLang}
        />
      }
    />
  );
}
