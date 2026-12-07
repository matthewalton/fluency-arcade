"use client";

import {
  answerLang,
  type Difficulty,
  type Direction,
} from "@fluency-arcade/core/game/types";
import type { LanguagePack } from "@fluency-arcade/core/packs/types";
import { useTranslations } from "next-intl";

import { leavesOnEscape } from "@/lib/keys";
import { useEscape } from "@/lib/useEscape";

import { KeyboardTip } from "../duel/KeyboardTip.tsx";
import { NamePlate } from "../duel/NamePlate";
import { useKeyboardTip } from "../duel/useKeyboardTip";
import { useWordbies } from "./useWordbies";
import { useWordbiesSounds } from "./useWordbiesSounds";
import { WordbiesBar } from "./WordbiesBar";
import { WordbiesGameOver } from "./WordbiesGameOver";
import { WordbiesHud } from "./WordbiesHud";
import { WordbiesInput } from "./WordbiesInput";
import { WordbiesOverlay } from "./WordbiesOverlay";
import { WordbiesScene } from "./WordbiesScene";

import styles from "../duel/game.module.css";
import w from "./wordbies.module.css";

/** Wordbies types answers: its keyboard tip shows once before the first run, as Word Strike's does. */
const TYPES_ANSWERS = { typesAnswers: true } as const;

/**
 * A Wordbies run in the duel frame (round 53, option A): BACK and sound in
 * the bar, then the name plate, the HUD and wave bar, the graveyard and the
 * answer input on the board, or game over in their place. Escape is BACK
 * outside a live run.
 */
export function Wordbies({
  pack,
  difficulty,
  direction,
  best,
  onMenu,
}: {
  pack: LanguagePack;
  difficulty: Difficulty;
  direction: Direction;
  /** The account's best in this pack; null for a guest. */
  best: number | null;
  onMenu: () => void;
}) {
  const t = useTranslations();

  const { state, start, answer } = useWordbies(
    pack,
    difficulty,
    direction,
    best,
  );
  const lang = answerLang(
    direction === "toTarget" ? pack.meta.target : pack.meta.base,
  );
  const tip = useKeyboardTip(TYPES_ANSWERS, lang, start);
  const { phase, hurtKey } = state;

  useWordbiesSounds(state);
  useEscape(onMenu, { enabled: leavesOnEscape(phase) });

  return (
    <main className={`${styles.screen} ${w.screen}`}>
      {hurtKey > 0 && (
        <div key={hurtKey} className={styles.hurtFlash} aria-hidden="true" />
      )}
      <WordbiesBar onMenu={onMenu} />
      {/* The two jolts are alike; taking turns on each heart lost replays it back to back. */}
      <div
        className={`${styles.board} ${w.board} ${hurtKey ? (hurtKey % 2 ? styles.boardJolt : styles.boardJoltAgain) : ""}`}
      >
        <NamePlate name={t("wordbies.name")} />
        <WordbiesHud state={state} />
        {phase === "gameOver" ? (
          <WordbiesGameOver state={state} pack={pack} onStart={tip.onStart} />
        ) : (
          <>
            <WordbiesScene
              state={state}
              label={t("wordbies.sceneAria")}
              overlay={<WordbiesOverlay state={state} onStart={tip.onStart} />}
            />
            <WordbiesInput
              phase={phase}
              answerLang={lang}
              wrongKey={state.wrongKey}
              onAnswer={answer}
            />
          </>
        )}
      </div>
      <KeyboardTip language={tip.language} onDone={tip.close} />
    </main>
  );
}
