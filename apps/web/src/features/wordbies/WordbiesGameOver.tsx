import type { WordbiesState } from "@fluency-arcade/core/features/wordbies/wordbies";
import { gotThrough } from "@fluency-arcade/core/features/wordbies/wordbiesRecord";
import type { Miss } from "@fluency-arcade/core/game/types";
import type { PackShell } from "@fluency-arcade/core/packs/types";
import { useTranslations } from "next-intl";
import { type CSSProperties, useId } from "react";

import { LangSpan } from "../../components/LangSpan";
import { Stik } from "../coach/Stik.tsx";
import { GameOverPanel } from "../duel/GameOverPanel";
import { TickIcon } from "../duel/ReviewIcons";

import o from "../duel/gameOver.module.css";
import w from "./wordbies.module.css";

/** A score as the four digits the game shows (0031). */
const padScore = (score: number) => String(score).padStart(4, "0");

/** The Wordbies at the top of game over, at Stik, who winces. */
const MOB = 3;

/** The words that reached Stik, each with its answer, in the shipped review list's rows. */
function GotThrough({ misses }: { misses: Miss[] }) {
  const t = useTranslations();
  const headingId = useId();

  return (
    <section className={o.review} aria-labelledby={headingId}>
      <h2 id={headingId} className={o.heading}>
        {t("wordbies.gotThrough", { n: misses.length })}
      </h2>
      <ol className={o.list}>
        {misses.map(({ round }, i) => (
          <li key={i} className={o.row}>
            <LangSpan t={round.prompt} className={o.asked} />
            <span className={`${o.line} ${o.answer}`}>
              <TickIcon />
              <LangSpan t={round.reveal} />
            </span>
          </li>
        ))}
      </ol>
    </section>
  );
}

/**
 * A Wordbies run's game over (round 53, `Wd53ADeskOver`): Stik wincing with
 * Wordbies at the door, then the shipped solo game over with the wave
 * reached and GOT THROUGH, and START to play again.
 */
export function WordbiesGameOver({
  state,
  pack,
  onStart,
}: {
  state: WordbiesState;
  pack: PackShell;
  onStart: () => void;
}) {
  const t = useTranslations();

  const misses = gotThrough(state);

  return (
    <>
      <div className={w.overStrip} aria-hidden="true">
        <Stik pose="miss" className={w.overStik} />
        {Array.from({ length: MOB }, (_, i) => (
          <span
            key={i}
            className={`${w.wordbie} ${w.mob}`}
            style={{ "--i": i } as CSSProperties}
          />
        ))}
      </div>
      <GameOverPanel
        state={{ ...state, practice: false }}
        pack={pack}
        onStart={onStart}
        coach={null}
        result={
          <>
            {t("wordbies.result", {
              score: padScore(state.score),
              wave: state.wave,
            })}
            {state.newBest && <span className={o.newBest}>{t("newBest")}</span>}
          </>
        }
        review={misses.length > 0 && <GotThrough misses={misses} />}
      />
    </>
  );
}
