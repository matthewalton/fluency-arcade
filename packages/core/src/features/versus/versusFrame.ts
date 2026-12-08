import { FUSE_SEGMENTS, RULES } from "../../config/game.ts";
import type { DuelAction } from "../../game/duel.ts";
import type { Round } from "../../game/types.ts";
import {
  loserSide,
  type RoomSnapshot,
  type Seat,
  type VersusRound,
} from "./versus.ts";
import { lockoutPips } from "./versusPairsView.ts";

/** Ask the server again if the next prompt hasn't come this long after its pause should have ended. */
const LATE_MS = 1_000;

/** A versus round as the duel reducer takes it; the answers stay empty until the round is decided. */
export function toRound(r: VersusRound): Round {
  return {
    ...r.round,
    accepted: r.result?.accepted ?? [],
    reveal: r.result?.reveal ?? r.round.prompt,
  };
}

/** What the duel reducer has been told so far. */
export interface FrameDone {
  countdown: boolean;
  count: number;
  /** Rounds whose prompt has shown. */
  started: number;
  resolved: number;
  over: boolean;
  /** When the last outcome showed, by the screen's clock (`perf`). */
  resolvedAt: number;
}

export const firstFrame = (): FrameDone => ({
  countdown: false,
  count: RULES.countdownFrom,
  started: 0,
  resolved: 0,
  over: false,
  resolvedAt: 0,
});

/** One frame's work: what to tell the reducer, in order, and what the screen shows. */
interface FrameStep {
  actions: DuelAction[];
  done: FrameDone;
  /** The open round's fuse segments still lit; null to leave them as they are. */
  fuseLit: number | null;
  /** A shared board: the lockout's pips still lit for this seat; null to leave them. */
  pips: number | null;
  /** Ask the server to catch up: a round's time is up, or the next prompt is late. */
  nudge: boolean;
}

/** What the screen draws from the frames: one value, so a frame sets it once. */
export interface FrameView {
  /** Rounds whose prompt has shown. */
  started: number;
  /** The open round's fuse segments still lit. */
  fuseLit: number;
  /** A shared board: the WRONG band's pips still lit while a wrong pair holds this seat off it; 0 when free to play. */
  pips: number;
}

/** The screen before the first frame: no prompt yet, the fuse full, no pips. */
export const firstView = (): FrameView => ({
  started: 0,
  fuseLit: FUSE_SEGMENTS,
  pips: 0,
});

/**
 * The screen after a frame. The same object when nothing changed, so a state
 * setter given it skips the redraw most frames would otherwise cost.
 */
export function frameView(
  view: FrameView,
  step: Pick<FrameStep, "done" | "fuseLit" | "pips">,
): FrameView {
  const next = {
    started: step.done.started,
    fuseLit: step.fuseLit ?? view.fuseLit,
    pips: step.pips ?? view.pips,
  };

  return next.started === view.started &&
    next.fuseLit === view.fuseLit &&
    next.pips === view.pips
    ? view
    : next;
}

/** The countdown number the server's clock says is showing. */
function countdownAt(first: VersusRound, now: number): number {
  const left = first.startsAt - now;

  return left > RULES.countdownGoMs
    ? Math.min(
        RULES.countdownFrom,
        Math.ceil((left - RULES.countdownGoMs) / RULES.countdownBeatMs),
      )
    : 0;
}

/**
 * A versus duel's frame (ADR 0002, 0012): walks the duel reducer forward to
 * where the server's rounds say the duel is, by the server's clock (`now`):
 * countdown beats, prompts at their start times, outcomes as they arrive, and
 * game over once the last outcome has been on screen for its reveal. `perf`
 * is the screen's own clock, which the reducer's timings use; `given` is what
 * this seat answered in a round, for its result.
 */
export function versusFrame(
  done: FrameDone,
  s: Pick<RoomSnapshot, "rounds" | "forfeit" | "winner">,
  seat: Seat,
  { now, perf }: { now: number; perf: number },
  given: (n: number) => string | undefined,
): FrameStep {
  const d = { ...done };
  const actions: DuelAction[] = [];
  const step = (): FrameStep => ({
    actions,
    done: d,
    fuseLit,
    pips,
    nudge,
  });
  let fuseLit: number | null = null;
  let pips: number | null = null;
  let nudge = false;
  const first = s.rounds.at(0);

  if (!first) {
    return step();
  }

  // A player left before the match was won: it ends now, mid-round or not.
  if (s.forfeit) {
    if (!d.over) {
      actions.push({ type: "gameOver", forfeit: true });
      d.over = true;
    }

    return step();
  }

  if (!d.countdown) {
    actions.push({ type: "countdown" });
    d.countdown = true;
  }

  if (d.started === 0) {
    const target = countdownAt(first, now);

    while (d.count > target) {
      actions.push({ type: "tick" });
      d.count -= 1;
    }
  }

  // Outcomes and prompts in order, as far as the server's clock has got.
  let stepped = true;

  while (stepped) {
    stepped = false;
    const current = d.started > 0 ? s.rounds.at(d.started - 1) : undefined;

    if (current?.result && d.resolved < d.started) {
      const { winner, reason } = current.result;

      actions.push({
        type: "resolve",
        loser: loserSide(winner, seat),
        reason,
        given: given(current.n),
        round: toRound(current),
        at: perf,
      });
      d.resolved += 1;
      d.resolvedAt = perf;
      stepped = true;
      continue;
    }

    const next = s.rounds.at(d.started);

    if (next && now >= next.startsAt && d.resolved === d.started) {
      const action = { round: toRound(next), at: perf, fuseMs: next.fuseMs };

      actions.push(
        d.started === 0
          ? { type: "start", ...action }
          : { type: "next", ...action },
      );
      d.started += 1;
      fuseLit = FUSE_SEGMENTS;
      stepped = true;
    }
  }

  const current = d.started > 0 ? s.rounds.at(d.started - 1) : undefined;

  if (current && !current.result) {
    const left = (current.deadline - now) / current.fuseMs;

    // Listening: the first saying's lead is over, so the fuse is drawn running
    // (the server set the deadline after it; the reducer ignores a repeat).
    if (current.round.spoken && left <= 1) {
      actions.push({ type: "spoken" });
    }

    fuseLit = Math.max(
      0,
      Math.min(FUSE_SEGMENTS, Math.ceil(left * FUSE_SEGMENTS)),
    );
    pips = lockoutPips(current.board?.lockedUntil[seat] ?? null, now);
    // Time's up: ask the server to end the round.
    nudge = left <= 0;
  } else if (current?.result && !s.winner && !s.rounds.at(d.started)) {
    // Decided, but no next prompt yet: it may have been missed.
    nudge = perf - d.resolvedAt > RULES.revealMs + LATE_MS;
  }

  if (
    s.winner &&
    !d.over &&
    d.resolved === s.rounds.length &&
    perf - d.resolvedAt >= RULES.revealMs
  ) {
    actions.push({ type: "gameOver" });
    d.over = true;
  }

  return step();
}
