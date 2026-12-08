import { WORDBIES } from "@fluency-arcade/core/config/game";
import {
  arrivesAt,
  type Fallen,
  walkedAtResume,
  type Wordbie,
  type WordbiesState,
} from "@fluency-arcade/core/features/wordbies/wordbies";
import type { CSSProperties, ReactNode } from "react";

import { LangSpan } from "../../components/LangSpan";
import { Stik } from "../coach/Stik.tsx";

import w from "./wordbies.module.css";

/** A walk's frames on the sprite sheet take this long each; the Wordbie steps forward once a frame. */
const WALK_FRAME_MS = 160;

/**
 * A Wordbie walking at Stik: its CSS walk runs from the scene's right edge to
 * Stik over its walk time, started `walked` ms in. It is paused with the
 * scene, and remounted when the run comes back, so a hidden tab that kept the
 * walk going can't put it ahead of the run clock.
 */
function Walker({
  wordbie,
  walked,
  closest,
}: {
  wordbie: Wordbie;
  walked: number;
  closest: boolean;
}) {
  const style = {
    "--walked": `${walked}ms`,
    "--walk": `${wordbie.walkMs}ms`,
    "--steps": Math.round(wordbie.walkMs / WALK_FRAME_MS),
    "--level": wordbie.tagLevel,
    "--levels-above": WORDBIES.tagLevels - 1 - wordbie.tagLevel,
  } as CSSProperties;

  return (
    <li className={`${w.walker} ${closest ? w.closest : ""}`} style={style}>
      <LangSpan t={wordbie.round.prompt} className={w.tag} />
      <span className={w.wordbie} aria-hidden="true" />
    </li>
  );
}

/** A Wordbie just knocked out, held where it stood: its answer on a teal tag, +1, and its knockout frames. */
function Knockout({ fallen }: { fallen: Fallen }) {
  const { wordbie, at } = fallen;
  const style = {
    "--x": 1 - Math.min(1, (at - wordbie.spawnAt) / wordbie.walkMs),
    "--level": wordbie.tagLevel,
    "--levels-above": WORDBIES.tagLevels - 1 - wordbie.tagLevel,
  } as CSSProperties;

  return (
    <li className={`${w.walker} ${w.fallen}`} style={style} aria-hidden="true">
      <LangSpan t={wordbie.round.reveal} className={`${w.tag} ${w.tagHit}`} />
      <span className={w.plusOne}>+1</span>
      <span className={`${w.wordbie} ${w.knockout}`} />
    </li>
  );
}

/**
 * The graveyard (round 53, option A): Stik at the left, the Wordbies walking
 * in from the right with their words on paper tags (the closest one's edged
 * red) and the ones just knocked out. `overlay` sits over it: START, the
 * countdown or the WAVE band. Everything stops while the run is paused.
 */
export function WordbiesScene({
  state,
  label,
  overlay,
}: {
  state: WordbiesState;
  label: string;
  overlay?: ReactNode;
}) {
  const closest = state.walking
    .toSorted((a, b) => arrivesAt(a) - arrivesAt(b))
    .at(0);
  const banded = state.bandUntil !== null;

  return (
    <div className={`${w.scene} ${state.pausedAt !== null ? w.paused : ""}`}>
      <Stik
        key={banded ? `wave-${state.wave}` : `hurt-${state.hurtKey}`}
        pose={banded ? "right" : state.hurtKey > 0 ? "miss" : "idle"}
        className={w.stik}
      />
      <ul className={w.walkers} aria-label={label}>
        {state.fallen.map((f) => (
          <Knockout key={`ko-${f.wordbie.id}`} fallen={f} />
        ))}
        {state.walking.map((b) => (
          <Walker
            key={`${b.id}-${state.resumedAt ?? 0}`}
            wordbie={b}
            walked={walkedAtResume(state, b)}
            closest={b === closest}
          />
        ))}
      </ul>
      {overlay}
    </div>
  );
}
