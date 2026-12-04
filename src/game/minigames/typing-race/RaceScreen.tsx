"use client";

import { FUSE_SEGMENTS } from "@/config/game";
import { DuelModeBar } from "@/features/duel/DuelModeBar";
import { FuseBar } from "@/features/duel/FuseBar";
import { KeyboardTip } from "@/features/duel/KeyboardTip.tsx";
import { NamePlate } from "@/features/duel/NamePlate";
import { useKeyboardTip } from "@/features/duel/useKeyboardTip";
import { useDuelSounds } from "@/features/sound/useDuelSounds";
import { answerLang, type MinigameScreenProps } from "@/game/types";
import { useStrings } from "@/i18n/StringsProvider";
import { leavesOnEscape } from "@/lib/keys";
import { useEscape } from "@/lib/useEscape";

import { timeBarLit } from "./race";
import { RaceBoard } from "./RaceBoard";
import { RaceGameOver } from "./RaceGameOver";
import { RaceHud } from "./RaceHud";
import { RaceReady } from "./RaceReady";
import { raceTextSetting } from "./raceTextSetting";
import { useRace } from "./useRace";

import styles from "@/features/duel/game.module.css";

import r from "./race.module.css";

/** Typing race types answers in the target language: its keyboard tip shows once before the first run. */
const TYPES_ANSWERS = { typesAnswers: true } as const;

/**
 * A Typing race run in the duel frame (board A, with round 41's header): BACK
 * and sound in the bar, then the name plate, the HUD, the time bar and the
 * page of text on the board.
 * Escape is BACK outside a live run.
 */
export function RaceScreen({
  pack,
  difficulty,
  account,
  onMenu,
  onOpenSignIn,
}: MinigameScreenProps) {
  const strings = useStrings();

  const text = raceTextSetting.use();
  const { state, secondsLeft, settled, start, type, enter } = useRace(
    pack,
    difficulty,
    text,
  );
  const tip = useKeyboardTip(
    TYPES_ANSWERS,
    answerLang(pack.meta.target),
    start,
  );
  const { phase } = state;
  const lit =
    phase === "playing"
      ? timeBarLit(secondsLeft * 1000)
      : phase === "gameOver"
        ? 0
        : FUSE_SEGMENTS;

  useDuelSounds({
    versus: false,
    phase,
    count: state.count,
    fxKey: 0,
    outcome: null,
    fuseLit: lit,
    lockedOut: false,
    result: phase === "gameOver" ? (state.newBest ? "win" : "lose") : null,
  });
  useEscape(onMenu, { enabled: leavesOnEscape(phase) });

  return (
    <main className={`${styles.screen} ${r.screen}`}>
      <DuelModeBar state={{ phase, fxKey: 0, outcome: null }} onMenu={onMenu} />
      <div className={`${styles.board} ${r.board}`}>
        <NamePlate name={strings.modes["typing-race"].toUpperCase()} />
        <RaceHud state={state} secondsLeft={secondsLeft} />
        <FuseBar
          lit={lit}
          active={phase !== "gameOver"}
          className={r.timeBar}
        />
        {phase === "idle" ? (
          <RaceReady
            text={text}
            onText={raceTextSetting.set}
            onStart={tip.onStart}
          />
        ) : phase === "gameOver" ? (
          <RaceGameOver
            state={state}
            pack={pack}
            settled={settled}
            signedIn={account.user != null}
            onStart={tip.onStart}
            onOpenSignIn={onOpenSignIn}
          />
        ) : (
          <RaceBoard
            state={state}
            pack={pack}
            text={text}
            onType={type}
            onEnter={enter}
          />
        )}
      </div>
      <KeyboardTip language={tip.language} onDone={tip.close} />
    </main>
  );
}
