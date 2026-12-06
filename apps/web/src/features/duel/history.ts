import { HISTORY_LIMITS } from "@fluency-arcade/core/config/game";
import { roundsByGame } from "@fluency-arcade/core/features/gauntlet/gauntlet";
import type { DuelState } from "@fluency-arcade/core/game/duel";
import type {
  MinigameId,
  RoundMinigameId,
} from "@fluency-arcade/core/game/minigames/shared/ids";
import type { Direction, PromptKind } from "@fluency-arcade/core/game/types";

import type { DailyStatus } from "@/features/daily/daily";
import type { DuelRecord } from "@/server/duelWrite";
import { recordDuel } from "@/server/history";
import { loadDaily, loadMissedLists } from "@/server/reads";

import { recordsDuel } from "../account/progress";
import type { MissedLists } from "../study/missedLists";

/** A random v4 uuid; crypto.randomUUID needs a secure context, which a LAN address isn't. */
export function newDuelId(): string {
  if (typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }

  const b = crypto.getRandomValues(new Uint8Array(16));

  b[6] = (b[6] & 0x0f) | 0x40;
  b[8] = (b[8] & 0x3f) | 0x80;
  const h = [...b].map((x) => x.toString(16).padStart(2, "0")).join("");

  return `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20)}`;
}

/** Duels on their way to word history; the missed list waits for them. */
const sending = new Set<Promise<void>>();

/** Resolves once every duel still being sent is in word history. */
export async function duelsSent(): Promise<void> {
  await Promise.all(sending);
}

/**
 * The account's missed items for these prompt kinds, in one read (null for a
 * guest), once any duel still being sent is in, so a duel just left counts.
 */
async function loadMissed(
  packId: string,
  promptKinds: readonly PromptKind[],
): Promise<MissedLists | null> {
  await duelsSent();

  return loadMissedLists(packId, promptKinds);
}

/**
 * `loadMissed`, or undefined when the read failed (offline). Hooks call this
 * rather than catching themselves: the React Compiler skips a hook with
 * conditionals inside a try block.
 */
export async function loadMissedOrOffline(
  packId: string,
  promptKinds: readonly PromptKind[],
): Promise<MissedLists | null | undefined> {
  try {
    return await loadMissed(packId, promptKinds);
  } catch {
    return undefined;
  }
}

/** The account's daily challenge status (null for a guest), once any duel still being sent is in, so a run just finished counts. */
export async function loadDailyStatus(
  packId: string,
): Promise<DailyStatus | null> {
  await duelsSent();

  return loadDaily(packId);
}

/**
 * Send a finished or abandoned duel to the account's word history (ADR 0008).
 * A guest sends nothing, and a duel with no rounds isn't kept.
 */
export function sendDuel(
  id: string,
  meta: {
    packId: string;
    minigameId: MinigameId;
    direction: Direction | null;
    daily?: { day: string };
  },
  state: DuelState,
  endedAt: number,
): Promise<void> {
  const { daily, ...rest } = meta;
  const record: DuelRecord = {
    id,
    ...rest,
    daily,
    mode: "solo",
    score: state.score,
    stageReached: state.stage,
    durationMs: Math.round(Math.max(0, endedAt - state.startedAt)),
    rounds: state.rounds.slice(0, HISTORY_LIMITS.maxRounds).map((p) => ({
      itemId: p.round.itemId,
      promptId: p.round.promptId,
      promptKind: p.round.promptKind,
      outcome: p.reason,
      given:
        p.reason === "timeout"
          ? null
          : (p.given ?? "").slice(0, HISTORY_LIMITS.maxGivenLength),
      answerMs: p.answerMs == null ? null : Math.round(p.answerMs),
      stage: p.stage,
      atMs: Math.round(p.atMs),
    })),
  };

  return sendRecord(record);
}

/**
 * Send a duel already shaped as word history keeps it (a Typing race run).
 * A guest sends nothing, and a duel with no rounds isn't kept. Never rejects.
 */
export function sendRecord(record: DuelRecord): Promise<void> {
  if (!recordsDuel(record.rounds.length)) {
    return Promise.resolve();
  }

  const sent = deliver(record);

  void track(sent);

  return sent;
}

/**
 * Send a finished or abandoned Gauntlet run's rounds to word history, as one
 * duel per minigame it dealt, since a duel is one minigame's (ADR 0008). Its
 * score is in the run itself, so these duels keep none. Never rejects.
 */
export async function sendRun(
  packId: string,
  state: DuelState,
  endedAt: number,
  directionOf: (game: RoundMinigameId) => Direction | null,
): Promise<void> {
  await Promise.all(
    roundsByGame(state.rounds).map(({ game, rounds }) =>
      sendDuel(
        newDuelId(),
        { packId, minigameId: game, direction: directionOf(game) },
        { ...state, rounds, score: 0 },
        endedAt,
      ),
    ),
  );
}

async function deliver(record: DuelRecord): Promise<void> {
  try {
    await recordDuel(record);
  } catch {
    // Offline or signed out elsewhere: this duel isn't kept.
  }
}

/** Holds a send in `sending` until it is in; `deliver` never rejects. */
async function track(sent: Promise<void>) {
  sending.add(sent);
  await sent;
  sending.delete(sent);
}
