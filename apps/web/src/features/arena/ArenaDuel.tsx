import type { LanguagePack } from "@fluency-arcade/core/packs/types";
import { useTranslations } from "next-intl";

import { NamePlate } from "../duel/NamePlate";
import { VersusModeBar } from "../versus/VersusModeBar";
import type { ArenaView } from "./arena";
import { ArenaChallenge } from "./ArenaChallenge";
import { ArenaHud } from "./ArenaHud";
import { ArenaCracks } from "./ArenaLanded";
import { ArenaRivalStrip } from "./ArenaRivalStrip";
import { useArenaAttacks } from "./useArenaAttacks";
import { useArenaDuel } from "./useArenaDuel";

import styles from "../duel/game.module.css";
import a from "./arena.module.css";

/**
 * An Arena match (board ArAStrikeDesk, option A · Rails): the duel frame
 * with your challenge, your hearts and charge, the incoming queue beside the
 * challenge, and the rival strip beside the frame; game over in the same
 * frame. An attack sent flies to the strip; one landed reddens and cracks
 * the frame (#515, round 48).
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
  const duel = useArenaDuel({ view, ...calls });
  const { state, current } = duel;
  const attacks = useArenaAttacks({ view, current, ...state, now: calls.now });
  const rivalName = view.rival.name ?? t("arena.nameless");
  const lost = state.phase === "resolving" && state.outcome?.loser === "you";
  const landed = attacks.landed.length > 0;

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
        backLabel={view.over ? undefined : t("arena.leaveAria")}
      />
      <div className={a.stage}>
        <div
          className={`${styles.board} ${a.board} ${lost ? styles.boardJolt : ""} ${landed ? a.boardLanded : ""}`}
        >
          {landed && <ArenaCracks />}
          <NamePlate name={t("nav.arena")} />
          <ArenaHud
            state={state}
            charge={view.charge.you}
            sending={attacks.sending}
          />
          <ArenaChallenge
            view={view}
            pack={pack}
            duel={duel}
            attacks={attacks}
            rivalName={rivalName}
            rematch={calls.rematch}
          />
        </div>
        {attacks.sending && (
          <span className={a.projectile} aria-hidden="true" />
        )}
        <ArenaRivalStrip
          rival={view.rival}
          name={rivalName}
          hearts={view.hearts.rival}
          rating={view.over?.ratingAfter.rival ?? view.rival.rating}
          charge={view.charge.rival}
          hit={attacks.sending}
        />
      </div>
    </main>
  );
}
