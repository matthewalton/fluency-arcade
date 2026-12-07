import type { LanguagePack } from "@fluency-arcade/core/packs/types";
import { useTranslations } from "next-intl";

import { getVersusMinigame } from "../../game/minigames";
import { NamePlate } from "../duel/NamePlate";
import { VersusBoard } from "../versus/VersusBoard";
import { VersusModeBar } from "../versus/VersusModeBar";
import type { ArenaView } from "./arena";
import { arenaBand } from "./arenaBand";
import { ArenaGameOver } from "./ArenaGameOver";
import { ArenaHud } from "./ArenaHud";
import { ArenaOverBar } from "./ArenaOverBar";
import { ArenaRivalStrip } from "./ArenaRivalStrip";
import { useArenaDuel } from "./useArenaDuel";

import styles from "../duel/game.module.css";
import a from "./arena.module.css";

/**
 * An Arena match (board ArAStrikeDesk, option A · Rails): the duel frame
 * with your challenge, your hearts and rating, and the rival strip beside it;
 * game over in the same frame.
 */
export function ArenaDuel({
  view,
  pack,
  calls,
}: {
  view: ArenaView;
  pack: LanguagePack;
  calls: {
    now: () => number;
    nudge: () => void;
    submit: (n: number, given: string) => Promise<void>;
    rematch: () => Promise<void>;
    leave: () => void;
  };
}) {
  const t = useTranslations();
  const { state, fuseLit, locked, board, onSubmit, minigame } = useArenaDuel({
    view,
    now: calls.now,
    submit: calls.submit,
    nudge: calls.nudge,
  });
  const rivalName = view.rival.name ?? t("arena.nameless");
  const lost = state.phase === "resolving" && state.outcome?.loser === "you";

  return (
    <main className={`${styles.screen} ${a.screen}`}>
      {lost && (
        <div
          key={state.fxKey}
          className={styles.hurtFlash}
          aria-hidden="true"
        />
      )}
      <VersusModeBar
        code={null}
        leave={view.over ? () => {} : calls.leave}
        back="/multiplayer"
      />
      <div className={a.stage}>
        <div
          className={`${styles.board} ${a.board} ${lost ? styles.boardJolt : ""}`}
        >
          <NamePlate name={t("nav.arena")} />
          <ArenaHud state={state} rating={view.you.rating} />
          <VersusBoard
            state={state}
            pack={pack}
            minigame={getVersusMinigame(minigame)}
            fuseLit={fuseLit}
            locked={locked}
            board={board}
            rivalName={rivalName}
            band={arenaBand(state.phase, state.outcome, t)}
            onSubmit={onSubmit}
            gameOverPanel={<ArenaGameOver view={view} rivalName={rivalName} />}
            overBar={
              <ArenaOverBar
                view={view}
                rivalName={rivalName}
                rematch={calls.rematch}
              />
            }
          />
        </div>
        <ArenaRivalStrip
          rival={view.rival}
          name={rivalName}
          hearts={view.hearts.rival}
          rating={view.over?.ratingAfter.rival ?? view.rival.rating}
        />
      </div>
    </main>
  );
}
