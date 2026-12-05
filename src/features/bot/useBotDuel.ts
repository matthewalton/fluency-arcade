import { useEffect, useEffectEvent, useReducer, useRef, useState } from "react";

import { BOTS, RULES, versusFuse } from "@/config/game";
import { useDuelSounds } from "@/features/sound/useDuelSounds";
import type { DuelAction } from "@/game/duel";
import { duelReducer, initialDuel } from "@/game/duel";
import type { BotMinigameId } from "@/game/minigames/shared/ids";
import { useRoundClock } from "@/game/useRoundClock";
import { seededRandom } from "@/lib/random";
import type { LanguagePack } from "@/packs/types";

import { dealDraw, isRightAnswer } from "../versus/versusRounds";
import { botExpression } from "./botExpression";
import { botRound, botSettings, type BotSetup, drawBotGame } from "./botGame";
import {
  type BotMoment,
  botMoment,
  type BotPlan,
  planBotRound,
} from "./botPlan";

/** How often the bot's bubble catches up with its plan. */
const FRAME_MS = 50;

/** One match against the bot: its game, the prompts it deals, and the seed its rounds and the bot's play come from. */
interface Match {
  game: BotMinigameId;
  seed: string;
  draw: string[];
}

/** The round on screen, as the bot plays it. */
interface BotRound {
  plan: BotPlan;
  /** When the round's clock started (performance.now); null until a Listening word has been said once. */
  startedAt: number | null;
  moment: BotMoment;
  /** The bot answered wrong, so it is out of the round. */
  out: boolean;
  /** How long its right answer took, once it struck first. */
  tookMs: number | null;
  /** The player answered wrong and is out of the round; what they answered. */
  youGiven: string | null;
}

const sameMoment = (a: BotMoment, b: BotMoment) =>
  a.kind === b.kind &&
  (a.kind !== "guess" || (b.kind === "guess" && a.text === b.text));

function newMatch(
  pack: LanguagePack,
  setup: BotSetup,
  previous: BotMinigameId | null,
): Match {
  const game = drawBotGame(pack, setup, previous);

  return {
    game,
    // The seed shows nowhere: it only keeps a match's rounds and the bot's play together.
    seed: crypto.randomUUID(),
    draw: dealDraw(pack, botSettings(setup.bot, setup.direction, game)),
  };
}

/**
 * Bot game controller (ADR 0021): versus rules through the duel reducer's
 * versus flag (ADR 0002, 0012), with the bot in place of the server. The
 * shared round clock runs the countdown, the fuse and the pause after each
 * outcome; this hook deals the rounds, plays the bot's plan for each against
 * the clock, and judges the player's answers. Nothing leaves the browser.
 */
export function useBotDuel(pack: LanguagePack, setup: BotSetup) {
  const [match, setMatch] = useState(() => newMatch(pack, setup, null));
  const settings = botSettings(setup.bot, setup.direction, match.game);
  const dealt = (m: Match, n: number) =>
    botRound(pack, settings, m.draw[n % m.draw.length], m.seed);
  const [state, dispatch] = useReducer(duelReducer, undefined, () =>
    initialDuel(dealt(match, 0), { versus: true }),
  );
  const [bot, setBot] = useState<BotRound | null>(null);
  // Rounds dealt this match.
  const dealtCount = useRef(0);

  /** Deals round `n` of the match and plans the bot's play for it. */
  const deal = (type: "start" | "next", n: number) => {
    const round = dealt(match, n);
    const fuseMs = versusFuse(
      2 * RULES.startHearts - state.hearts.you - state.hearts.rival,
    );
    const at = performance.now();

    dispatch({ type, round, at, fuseMs });
    dealtCount.current = n + 1;
    setBot({
      plan: planBotRound({
        bot: BOTS[setup.bot],
        pack,
        round,
        minigame: match.game,
        fuseMs,
        random: seededRandom(`${match.seed}:${n}`),
      }),
      startedAt: round.spoken ? null : at,
      moment: { kind: "dots" },
      out: false,
      tookMs: null,
      youGiven: null,
    });
  };

  const fuseLit = useRoundClock({
    state,
    dispatch,
    begin: () => deal("start", 0),
    advance: () => deal("next", dealtCount.current),
  });

  // A bot game has no ready screen: it opens on the countdown.
  useEffect(() => {
    dispatch({ type: "countdown" });
  }, []);

  const resolve = (
    action: Omit<Extract<DuelAction, { type: "resolve" }>, "type" | "at">,
  ) => dispatch({ type: "resolve", ...action, at: performance.now() });

  // The bot's play: its bubble follows the plan, and its final answer lands on time.
  const frame = useEffectEvent(() => {
    if (!bot || state.phase !== "playing" || bot.moment.kind === "answered") {
      return;
    }

    const now = performance.now();
    const startedAt = bot.startedAt ?? (state.promptSpoken ? now : null);

    if (startedAt == null) {
      return;
    }

    const moment = botMoment(bot.plan, now - startedAt);

    if (moment.kind === "answered" && bot.plan.right) {
      setBot({ ...bot, startedAt, moment, tookMs: now - startedAt });
      resolve({
        loser: "you",
        reason: "correct",
        given: bot.youGiven ?? undefined,
      });
    } else if (moment.kind === "answered") {
      setBot({ ...bot, startedAt, moment, out: true });

      // Both sides wrong: nobody takes the round.
      if (bot.youGiven != null) {
        resolve({ loser: null, reason: "wrong", given: bot.youGiven });
      }
    } else if (!sameMoment(moment, bot.moment) || startedAt !== bot.startedAt) {
      setBot({ ...bot, startedAt, moment });
    }
  });

  useEffect(() => {
    if (state.phase !== "playing") {
      return;
    }

    const id = window.setInterval(frame, FRAME_MS);

    return () => window.clearInterval(id);
  }, [state.phase, state.round]);

  /** The player's answer: right takes the round; wrong puts them out of it, and ends it if the bot is out too. */
  const onSubmit = (answer: string) => {
    if (state.phase !== "playing" || !bot || bot.youGiven != null) {
      return;
    }

    if (isRightAnswer(pack, state.round, answer)) {
      resolve({ loser: "rival", reason: "correct", given: answer });
    } else if (bot.out) {
      resolve({ loser: null, reason: "wrong", given: answer });
    } else {
      setBot({ ...bot, youGiven: answer });
    }
  };

  /** Listening: the word has been said once, so the round's fuse and the bot's clock start. */
  const onSpoken = () => dispatch({ type: "spoken" });

  /** PLAY AGAIN: the same bot, the same game or RANDOM's next draw, from the countdown. */
  const playAgain = () => {
    setMatch(newMatch(pack, setup, match.game));
    setBot(null);
    dispatch({ type: "countdown" });
  };

  // Out of the open round: the player after a wrong answer, the bot after its own (its answer shows until game over).
  const youOut = state.phase === "playing" && bot?.youGiven != null;
  const botWrong =
    bot?.out === true && state.phase !== "gameOver" ? bot.plan.answer : null;

  useDuelSounds({
    versus: true,
    phase: state.phase,
    count: state.count,
    fxKey: state.fxKey,
    outcome: state.outcome,
    fuseLit,
    lockedOut: youOut,
    result:
      state.phase === "gameOver"
        ? state.hearts.rival === 0
          ? "win"
          : "lose"
        : null,
  });

  return {
    state,
    fuseLit,
    match,
    bot,
    youOut,
    botWrong,
    face: botExpression({
      phase: state.phase,
      loser: state.outcome?.loser ?? null,
      botOut: botWrong != null,
      botHearts: state.hearts.rival,
    }),
    onSubmit,
    onSpoken,
    playAgain,
  };
}
