/**
 * Arena (#418): what the server tells each player's browser about their
 * match. Plain data and pure helpers, shared by the server and the browser.
 * Each player's challenges are private: a player's view never holds the
 * rival's prompts, only the rival's name, pack, rating and hearts.
 */
import type { ArenaMinigameId } from "@fluency-arcade/core/game/minigames/shared/ids";
import type {
  LangText,
  Reason,
  Round,
  Side,
} from "@fluency-arcade/core/game/types";

import type { Seat } from "../versus/versus.ts";
import type { AttackKind } from "./arenaAttacks.ts";

/** The match's realtime channel: the server pings it when something changes; each browser then reads its own view. */
export const arenaChannel = (matchId: string) => `arena:${matchId}`;

/** A seat's presence on its match's channel. */
export const arenaClientId = (matchId: string, seat: Seat) =>
  `${arenaChannel(matchId)}:${seat}`;

/** The route a browser reads its view of a match from; `?listens=1` when it has a voice for its pack. */
export const arenaStatePath = (matchId: string) =>
  `/api/arena/${encodeURIComponent(matchId)}`;

/** One player in a match. */
export interface ArenaPlayer {
  /** The account's name; null when blank or deleted. */
  name: string | null;
  packId: string;
  /** Their Arena rating in their pack when the match started. */
  rating: number;
}

/** One of this player's challenges as their browser may see it: the answers arrive with its result. */
export interface ArenaRoundView {
  n: number;
  /** The format the challenge is played in. */
  minigame: ArenaMinigameId;
  /** The prompt, without `accepted` and `reveal` until it is decided; a matching board's tiles by key. */
  round: Omit<Round, "accepted" | "reveal">;
  fuseMs: number;
  /** Server clock, ms since the epoch. */
  startsAt: number;
  deadline: number;
  /** A matching board: the tile keys of the pairs claimed so far. */
  claimed: string[];
  /** The attacks that landed on this challenge (#515). */
  attacks: AttackKind[];
  /** The attack its right answer sent, if one. */
  sent: AttackKind | null;
  /** The incoming attack its right answer cancelled, if one. */
  blocked: AttackKind | null;
  result: null | {
    reason: Reason;
    accepted: string[];
    reveal: LangText;
  };
}

/** An attack in flight between the players (#515): sent, then cancelled or landed. Times by the server's clock, ms since the epoch. */
export interface ArenaAttackView {
  /** The sender's seat and challenge: unique in the match. */
  id: string;
  kind: AttackKind;
  sentAt: number;
  landsAt: number;
  /** When the receiver's right answer cancelled it; null when it wasn't. */
  cancelledAt: number | null;
}

/** A challenge that cost this player a heart, for game over. */
export interface ArenaMiss {
  prompt: LangText;
  reveal: LangText;
  reason: Exclude<Reason, "correct">;
}

/** How the match ended, for this player. */
export interface ArenaOver {
  winner: Side;
  reason: "hearts" | "left";
  /** Each player's Arena rating after the match. */
  ratingAfter: Record<Side, number>;
  missed: ArenaMiss[];
}

/** A match as one player's browser sees it. */
export interface ArenaView {
  id: string;
  you: ArenaPlayer;
  rival: ArenaPlayer;
  hearts: Record<Side, number>;
  /** Each player's charge toward their next attack (#515). */
  charge: Record<Side, number>;
  /** Attacks the rival sent this player, oldest first. */
  incoming: ArenaAttackView[];
  /** Attacks this player sent the rival, oldest first. */
  sent: ArenaAttackView[];
  rounds: ArenaRoundView[];
  over: ArenaOver | null;
  /** Who has pressed REMATCH since it ended. */
  rematch: Record<Side, boolean>;
  /** The match a rematch started, once both pressed it. */
  rematchId: string | null;
  /** The server's clock when it answered, ms since the epoch: the browser times challenges by it. */
  serverNow: number;
}

/** Whether a reply from the match's route is a view (a guest, or a match the account isn't in, gets null). */
export const isArenaView = (v: unknown): v is ArenaView =>
  typeof v === "object" &&
  v !== null &&
  "id" in v &&
  typeof v.id === "string" &&
  "rounds" in v &&
  Array.isArray(v.rounds);
