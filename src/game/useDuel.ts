"use client";

import { useQueryClient } from "@tanstack/react-query";
import { useCallback, useEffect, useReducer, useRef, useState } from "react";

import { boardFuseMs, FUSE_SEGMENTS, RULES } from "@/config/game";
import { promptKindsOf } from "@/game/minigames";
import { loadMissed, newDuelId, sendDuel } from "@/lib/history";
import { isAcceptedAnswer } from "@/lib/matching";
import { getBest, recordBest } from "@/lib/progress";
import { keepOnly } from "@/lib/wordbookFilter";
import { WORD_STATS_KEY } from "@/lib/wordStats";
import type { LanguagePack } from "@/packs/types";

import { type BoardClock, clockFor } from "./boardClock";
import { dailyDraw, dailyWords } from "./daily";
import { duelReducer, initialDuel } from "./duel";
import type { Minigame, MinigameOptions, RoundDraw } from "./types";

/** The day's set a daily challenge asks (`dailyWords`). */
export interface DailyRun {
  day: string;
}

/**
 * Solo duel controller: wires the pure reducer to timers, the CPU rival, best
 * scores and word history (accounts only). A versus controller would replace the fuse/CPU part
 * with server messages while reusing `duelReducer` and the same screen.
 *
 * A practice duel (accounts only) deals only the missed items, any tier, and
 * keeps no best score; its rounds still go into word history. A filtered
 * Wordbook hands it `practiceOnly`, and it deals only missed items in that list.
 *
 * A daily challenge (accounts only) asks the day's fixed set in order and ends
 * after the last item; it keeps no best score either, and its rounds go into
 * word history.
 */
export function useDuel(
  pack: LanguagePack,
  minigame: Minigame,
  opts: MinigameOptions,
  practice = false,
  daily: DailyRun | null = null,
  practiceOnly: readonly string[] | null = null,
) {
  // Opens on the ready screen; START runs the countdown, then the first round.
  const [state, dispatch] = useReducer(duelReducer, undefined, () =>
    initialDuel(minigame.sampleRound(pack, opts), {
      practice,
      dailyTotal: daily && dailyWords(pack, daily.day).length,
    }),
  );
  const [fuseLit, setFuseLit] = useState(FUSE_SEGMENTS);
  // Whether this duel's send to word history has finished (also true for a guest, which sends nothing).
  const [settled, setSettled] = useState(false);

  const roundRef = useRef(state.round);

  useEffect(() => {
    roundRef.current = state.round;
  }, [state.round]);

  // Best score for this pack + minigame; a practice duel has none.
  useEffect(() => {
    dispatch({
      type: "loadBest",
      best: practice || daily ? null : getBest(pack.meta.id, minigame.id),
    });
  }, [pack.meta.id, minigame.id, practice, daily]);

  // The duel's draw order; each duel, play again included, starts a fresh one.
  const drawRef = useRef<RoundDraw | null>(null);
  // The missed list as loaded, until the reducer's copy is in state.
  const loadedMissedRef = useRef<string[] | null>(null);

  // Items last missed in this prompt kind, for comebacks and the draw order
  // (accounts only). Play again carries the list on from the duel's rounds
  // instead of reloading. If it arrives after the first round, the draw
  // works the missed items in from then on.
  const { direction } = opts;

  useEffect(() => {
    let live = true;
    // A minigame that picks its direction per round works in what was missed either way.
    const load = async () => {
      try {
        const lists = await loadMissed(
          pack.meta.id,
          promptKindsOf(minigame, direction),
        );

        if (!live) {
          return;
        }

        const itemIds = lists
          ? [...new Set(Object.values(lists).flat())]
          : null;

        loadedMissedRef.current = itemIds;

        if (itemIds?.length) {
          drawRef.current?.workIn(itemIds);
        }

        dispatch({ type: "loadLastMissed", itemIds });
      } catch {
        // Offline: no comebacks this time.
      }
    };

    void load();

    return () => {
      live = false;
    };
  }, [pack.meta.id, minigame, direction]);

  useEffect(() => {
    // Every solo score is offered; progress sends it if it may be a new best.
    if (state.phase === "gameOver" && !practice && !daily) {
      recordBest(pack.meta.id, minigame.id, state.score);
    }
  }, [state.phase, state.score, pack.meta.id, minigame.id, practice, daily]);

  // Word history: each duel is sent once, at game over or when the player
  // leaves it (ADR 0008). The id is set when the first prompt shows and
  // cleared once sent.
  const queryClient = useQueryClient();
  const duelIdRef = useRef<string | null>(null);
  const stateRef = useRef(state);

  useEffect(() => {
    stateRef.current = state;
  }, [state]);
  const send = useCallback(() => {
    const id = duelIdRef.current;

    if (!id) {
      return;
    }

    duelIdRef.current = null;
    const meta = {
      packId: pack.meta.id,
      minigameId: minigame.id,
      direction: minigame.usesDirection ? opts.direction : null,
      daily: daily ?? undefined,
    };
    // `settled` tells a daily challenge's game over that its streak is in. sendDuel never rejects.
    const settle = async () => {
      await sendDuel(id, meta, stateRef.current, performance.now());
      setSettled(true);
      // The Wordbook's open rows ask the round log again for this duel's answers.
      await queryClient.invalidateQueries({ queryKey: [WORD_STATS_KEY] });
    };

    void settle();
  }, [pack.meta.id, minigame, opts.direction, daily, queryClient]);
  const sendRef = useRef(send);

  useEffect(() => {
    sendRef.current = send;
  }, [send]);

  useEffect(() => {
    if (state.phase === "gameOver") {
      send();
    }
  }, [state.phase, send]);

  // Leaving mid-duel (MENU) unmounts the duel; a closed tab loses it.
  useEffect(() => {
    const current = sendRef;

    return () => current.current();
  }, []);

  /**
   * A fresh draw order for a new duel, with the missed items fixed as the duel
   * starts. A practice duel deals only those; should none have loaded, it
   * falls back to the usual draw rather than having nothing to ask.
   */
  const startDraw = useCallback(() => {
    if (daily) {
      return dailyDraw(pack, daily.day);
    }

    const missed = stateRef.current.lastMissed ?? loadedMissedRef.current;
    const practiceItems =
      practice && missed
        ? (minigame.practiceItems?.(
            pack,
            practiceOnly ? keepOnly(missed, practiceOnly) : missed,
          ) ?? [])
        : [];

    if (practiceItems.length && minigame.startPracticeDraw) {
      return minigame.startPracticeDraw(pack, opts, practiceItems);
    }

    const draw = minigame.startDraw(pack, opts);

    if (missed?.length) {
      draw.workIn(missed);
    }

    return draw;
  }, [minigame, pack, opts, practice, daily, practiceOnly]);

  const advance = useCallback(() => {
    drawRef.current ??= startDraw();
    const last = stateRef.current.rounds.at(-1);

    if (last) {
      drawRef.current.settle?.(last.round, last.reason);
    }

    const round = drawRef.current.next();

    setFuseLit(FUSE_SEGMENTS);
    dispatch({ type: "next", round, at: performance.now() });
  }, [startDraw]);

  // A Matching pairs board has one fuse, started when the board is dealt. Each pair
  // made moves on to a new round, so the deadline outlives the round.
  const boardClockRef = useRef<BoardClock | null>(null);

  // Fuse timer while a prompt is live; Listening's waits until its word has been said once.
  const { board } = state.round;

  useEffect(() => {
    if (state.phase !== "playing" || !state.promptSpoken) {
      return;
    }

    const total = board
      ? boardFuseMs(state.fuseMs, board.pairs.length)
      : state.fuseMs;
    let deadline = performance.now() + total;

    if (board) {
      boardClockRef.current = clockFor(
        boardClockRef.current,
        board.id,
        performance.now(),
        total,
      );
      deadline = boardClockRef.current.deadline;
    }

    const id = window.setInterval(() => {
      const left = (deadline - performance.now()) / total;

      if (left <= 0) {
        window.clearInterval(id);
        setFuseLit(0);
        dispatch({
          type: "resolve",
          loser: "you",
          reason: "timeout",
          at: performance.now(),
        });
      } else {
        setFuseLit(Math.ceil(left * FUSE_SEGMENTS));
      }
    }, 50);

    return () => window.clearInterval(id);
  }, [state.phase, state.round, state.fuseMs, board, state.promptSpoken]);

  // Matching pairs: each pair's animation ends on its own time, however many are running.
  const { animating } = state;

  useEffect(() => {
    const timers = animating.map((a) =>
      window.setTimeout(
        () => dispatch({ type: "pairDone", key: a.key }),
        Math.max(0, a.doneAt - performance.now()),
      ),
    );

    return () => timers.forEach((t) => window.clearTimeout(t));
  }, [animating]);

  // After an outcome: hold it on screen, then the next prompt or game over.
  const { phase, outcome, fxKey } = state;

  useEffect(() => {
    if (phase !== "resolving" || !outcome) {
      return;
    }

    // A wrong Matching pairs pair has no answer to reveal: its tiles just shake.
    const reveal =
      outcome.reason === "timeout" ||
      (outcome.reason === "wrong" && !state.round.board);
    const delay = reveal
      ? RULES.revealMs
      : outcome.stageCleared
        ? RULES.stageClearMs
        : RULES.hitPauseMs;
    const t = window.setTimeout(() => {
      if (outcome.gameOver) {
        dispatch({ type: "gameOver" });
      } else {
        advance();
      }
    }, delay);

    return () => window.clearTimeout(t);
  }, [phase, outcome, fxKey, advance, state.round.board]);

  // Countdown: one beat per number, a shorter one on GO, then the first round.
  const { count } = state;

  useEffect(() => {
    if (phase !== "countdown") {
      return;
    }

    const t = window.setTimeout(
      () => {
        if (count > 0) {
          dispatch({ type: "tick" });
        } else {
          setFuseLit(FUSE_SEGMENTS);
          duelIdRef.current = newDuelId();
          setSettled(false);
          boardClockRef.current = null;
          drawRef.current = startDraw();
          dispatch({
            type: "start",
            round: drawRef.current.next(),
            at: performance.now(),
          });
        }
      },
      count > 0 ? RULES.countdownBeatMs : RULES.countdownGoMs,
    );

    return () => window.clearTimeout(t);
  }, [phase, count, startDraw]);

  /** START on the ready screen, or play again after game over. */
  const start = useCallback(() => dispatch({ type: "countdown" }), []);

  const submit = useCallback(
    (answer: string, itemId?: string) => {
      // A minigame that lets the player choose the item judges the pair they made.
      const round =
        itemId && minigame.pickRound
          ? minigame.pickRound(roundRef.current, itemId)
          : roundRef.current;
      const correct = isAcceptedAnswer(
        answer,
        round.accepted,
        pack.matching,
        round.answerLang.code,
      );

      dispatch({
        type: "resolve",
        round,
        loser: correct ? "rival" : "you",
        reason: correct ? "correct" : "wrong",
        given: answer,
        at: performance.now(),
      });
    },
    [pack.matching, minigame],
  );

  /** Listening: the round's word has been said once. */
  const spoken = useCallback(() => dispatch({ type: "spoken" }), []);

  return { state, fuseLit, settled, start, submit, spoken };
}
