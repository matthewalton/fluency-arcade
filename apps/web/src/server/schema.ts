/**
 * Database schema. The first four tables are Better Auth's (user, session,
 * account, verification) and must keep these field names; then game data
 * owned by an account (ADR 0006, ADR 0008 for word history, and Gauntlet
 * runs); the challenge ratings every account's answers move (ADR 0024); and
 * the versus rooms, which belong to no account (ADR 0012), and the
 * versus record finished matches leave for the accounts that played them;
 * last Arena (#418): each account's Arena rating per pack, and its matches
 * with each player's private challenges.
 */
import {
  ARENA_ATTACKS,
  DIFFICULTIES,
  GAUNTLET_MODES,
  RACE_TEXTS,
} from "@fluency-arcade/core/config/game";
import {
  ARENA_MINIGAME_IDS,
  VERSUS_MINIGAME_IDS,
} from "@fluency-arcade/core/game/minigames/shared/ids";
import type {
  Direction,
  PromptKind,
  Reason,
} from "@fluency-arcade/core/game/types";
import { sql } from "drizzle-orm";
import {
  bigserial,
  boolean,
  date,
  index,
  integer,
  pgTable,
  primaryKey,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";

export const DIRECTIONS = [
  "toTarget",
  "toBase",
] as const satisfies readonly Direction[];
export const PROMPT_KINDS = [
  ...DIRECTIONS,
  "gap",
  "matchToTarget",
  "matchToBase",
  "typing",
] as const satisfies readonly PromptKind[];
/** A round's outcome for the player: the duel's reason (correct, wrong, timeout). */
export const OUTCOMES = [
  "correct",
  "wrong",
  "timeout",
] as const satisfies readonly Reason[];
/** A versus room's two seats: PLAYER 1 made the room, PLAYER 2 joined it. */
export const SEATS = ["p1", "p2"] as const;
/** How an account's recorded game was played: on its own (solo, daily, practice, Gauntlet), in a versus room, in an Arena match, or against a bot (bot games were removed in #525; their old rows still read). */
export const DUEL_MODES = ["solo", "versus", "bot", "arena"] as const;
/** How a versus match ended: the loser ran out of hearts (or lost a Typing race), left before it was won, or a Typing race was a tie. */
export const MATCH_ENDS = ["hearts", "left", "draw"] as const;

/** How an Arena match ended: the loser ran out of hearts, or left (or dropped) before it was won. */
export const ARENA_ENDS = ["hearts", "left"] as const;

const createdAt = () => timestamp("created_at").notNull().defaultNow();
const updatedAt = () =>
  timestamp("updated_at")
    .notNull()
    .defaultNow()
    .$onUpdate(() => new Date());

export const user = pgTable(
  "user",
  {
    id: text("id").primaryKey(),
    name: text("name").notNull(),
    email: text("email").notNull().unique(),
    emailVerified: boolean("email_verified").notNull().default(false),
    image: text("image"),
    /**
     * The account's username (a Better Auth additional field), unique ignoring
     * case. Null only until an account made before usernames first reads it.
     */
    username: text("username"),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [uniqueIndex("user_username_lower_idx").on(sql`lower(${t.username})`)],
);

export const session = pgTable(
  "session",
  {
    id: text("id").primaryKey(),
    expiresAt: timestamp("expires_at").notNull(),
    token: text("token").notNull().unique(),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
    ipAddress: text("ip_address"),
    userAgent: text("user_agent"),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
  },
  (t) => [index("session_user_id_idx").on(t.userId)],
);

export const account = pgTable(
  "account",
  {
    id: text("id").primaryKey(),
    accountId: text("account_id").notNull(),
    providerId: text("provider_id").notNull(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    accessToken: text("access_token"),
    refreshToken: text("refresh_token"),
    idToken: text("id_token"),
    accessTokenExpiresAt: timestamp("access_token_expires_at"),
    refreshTokenExpiresAt: timestamp("refresh_token_expires_at"),
    scope: text("scope"),
    password: text("password"),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [index("account_user_id_idx").on(t.userId)],
);

export const verification = pgTable(
  "verification",
  {
    id: text("id").primaryKey(),
    identifier: text("identifier").notNull(),
    value: text("value").notNull(),
    expiresAt: timestamp("expires_at").notNull(),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [index("verification_identifier_idx").on(t.identifier)],
);

/** An account's best score, per language pack and minigame. */
export const bestScore = pgTable(
  "best_score",
  {
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    packId: text("pack_id").notNull(),
    minigameId: text("minigame_id").notNull(),
    score: integer("score").notNull(),
    updatedAt: updatedAt(),
  },
  (t) => [primaryKey({ columns: [t.userId, t.packId, t.minigameId] })],
);

/**
 * An account's daily challenge streak in one language pack: the last UTC day
 * it completed the challenge, the run of days ending there, and its longest.
 */
export const dailyStreak = pgTable(
  "daily_streak",
  {
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    packId: text("pack_id").notNull(),
    lastDay: date("last_day", { mode: "string" }).notNull(),
    current: integer("current").notNull(),
    best: integer("best").notNull(),
    updatedAt: updatedAt(),
  },
  (t) => [primaryKey({ columns: [t.userId, t.packId] })],
);

const userId = () =>
  text("user_id")
    .notNull()
    .references(() => user.id, { onDelete: "cascade" });

/** One finished or abandoned duel played by an account, or its part of a versus match. */
export const duel = pgTable(
  "duel",
  {
    id: uuid("id").primaryKey(),
    userId: userId(),
    packId: text("pack_id").notNull(),
    minigameId: text("minigame_id").notNull(),
    /** Null for minigames without a direction. */
    direction: text("direction", { enum: DIRECTIONS }),
    /** Rows from before modes were kept are solo. */
    mode: text("mode", { enum: DUEL_MODES }).notNull().default("solo"),
    score: integer("score").notNull(),
    stageReached: integer("stage_reached").notNull(),
    rounds: integer("rounds").notNull(),
    startedAt: timestamp("started_at").notNull(),
    endedAt: timestamp("ended_at").notNull(),
  },
  (t) => [index("duel_user_id_ended_at_idx").on(t.userId, t.endedAt)],
);

/** The round log: every round an account played. Append-only. */
export const roundResult = pgTable(
  "round_result",
  {
    id: bigserial("id", { mode: "number" }).primaryKey(),
    duelId: uuid("duel_id")
      .notNull()
      .references(() => duel.id, { onDelete: "cascade" }),
    userId: userId(),
    packId: text("pack_id").notNull(),
    itemId: text("item_id").notNull(),
    promptId: text("prompt_id").notNull(),
    promptKind: text("prompt_kind", { enum: PROMPT_KINDS }).notNull(),
    outcome: text("outcome", { enum: OUTCOMES }).notNull(),
    /** What the player typed or picked; null on a timeout. */
    given: text("given"),
    /** Null on a timeout. */
    answerMs: integer("answer_ms"),
    stage: integer("stage").notNull(),
    at: timestamp("at").notNull(),
  },
  (t) => [
    index("round_result_user_item_idx").on(t.userId, t.packId, t.itemId),
    index("round_result_user_at_idx").on(t.userId, t.at),
  ],
);

/** Item stats: running totals per item and prompt kind, rebuildable from the round log. */
export const itemStat = pgTable(
  "item_stat",
  {
    userId: userId(),
    packId: text("pack_id").notNull(),
    itemId: text("item_id").notNull(),
    promptKind: text("prompt_kind", { enum: PROMPT_KINDS }).notNull(),
    right: integer("right").notNull().default(0),
    wrong: integer("wrong").notNull().default(0),
    timeouts: integer("timeouts").notNull().default(0),
    /** Right answers in a row, reset by a wrong answer or timeout. */
    streak: integer("streak").notNull().default(0),
    lastOutcome: text("last_outcome", { enum: OUTCOMES }).notNull(),
    firstSeenAt: timestamp("first_seen_at").notNull(),
    lastSeenAt: timestamp("last_seen_at").notNull(),
    lastMissedAt: timestamp("last_missed_at"),
  },
  (t) => [
    primaryKey({ columns: [t.userId, t.packId, t.itemId, t.promptKind] }),
  ],
);

/**
 * One finished Gauntlet run played by an account: the pack, the mode and the
 * rounds survived. Every run is kept, so a week's runs can be ranked as well
 * as each account's best (the highest run per pack and mode).
 */
export const gauntletRun = pgTable(
  "gauntlet_run",
  {
    /** Made by the browser, so a run sent twice is kept once. */
    id: uuid("id").primaryKey(),
    userId: userId(),
    packId: text("pack_id").notNull(),
    mode: text("mode", { enum: GAUNTLET_MODES }).notNull(),
    rounds: integer("rounds").notNull(),
    finishedAt: timestamp("finished_at").notNull().defaultNow(),
  },
  (t) => [
    index("gauntlet_run_best_idx").on(t.userId, t.packId, t.mode, t.rounds),
    index("gauntlet_run_week_idx").on(t.packId, t.mode, t.finishedAt),
  ],
);

/**
 * Challenge ratings: how hard each challenge (an item asked in one prompt
 * kind) is in its pack, an Elo rating moved by every account's answers
 * (ADR 0024). Belongs to no account; a challenge with no row reads its seed.
 */
export const challengeRating = pgTable(
  "challenge_rating",
  {
    packId: text("pack_id").notNull(),
    itemId: text("item_id").notNull(),
    promptKind: text("prompt_kind", { enum: PROMPT_KINDS }).notNull(),
    rating: integer("rating").notNull(),
    /** Rounds counted into the rating; K falls as it grows. */
    answers: integer("answers").notNull(),
    updatedAt: updatedAt(),
  },
  (t) => [primaryKey({ columns: [t.packId, t.itemId, t.promptKind] })],
);

/** A seat's account. Deleting the account clears it, so the other player's record keeps the match. */
const seatUserId = (name: string) =>
  text(name).references(() => user.id, { onDelete: "set null" });

/**
 * A versus room: two players racing one minigame with the room maker's pack
 * and difficulty (and direction, for Word Strike). A code is taken while its room hasn't expired;
 * expired rooms are deleted, rounds and all, when the next room is made.
 * Only the current match's rounds are kept: a rematch deletes the last ones.
 */
export const versusRoom = pgTable(
  "versus_room",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    code: text("code").notNull(),
    packId: text("pack_id").notNull(),
    /** The minigame the current match plays, and the next unless PLAYER 1 changes it. Rooms made before Gap Guard rooms are Word Strike. */
    minigame: text("minigame", { enum: VERSUS_MINIGAME_IDS })
      .notNull()
      .default("word-strike"),
    /** A RANDOM room's ticked games, which `minigame` is drawn from for each match; null for a room with one fixed game. */
    randomGames: text("random_games", { enum: VERSUS_MINIGAME_IDS }).array(),
    /** Word Strike only; a Gap Guard room keeps the maker's but ignores it. */
    direction: text("direction", { enum: DIRECTIONS }).notNull(),
    difficulty: text("difficulty", { enum: DIFFICULTIES }).notNull(),
    /** Typing race only: WORDS or SENTENCES. Rooms made before Typing race rooms have WORDS. */
    raceText: text("race_text", { enum: RACE_TEXTS })
      .notNull()
      .default("words"),
    /** Prompt ids in the order the rounds deal them: words in Word Strike, gap sentences in Gap Guard; a Typing race's pieces of text. */
    draw: text("draw").array().notNull(),
    /** An account's name; null for a guest. */
    p1Name: text("p1_name"),
    /** The account in the seat, from the session on the server; null for a guest, never linked later. */
    p1UserId: seatUserId("p1_user_id"),
    /** SHA-256 of the secret the player's browser holds for its seat. */
    p1Token: text("p1_token").notNull(),
    p2Name: text("p2_name"),
    p2UserId: seatUserId("p2_user_id"),
    /** Null until someone joins. */
    p2Token: text("p2_token"),
    /** Counts the room's matches: a rematch adds one and starts the rounds again. */
    match: integer("match").notNull().default(1),
    /** Counts PLAYER 1's changes of the room's game, difficulty and direction, so every change reaches both browsers (`snapshotSeq`). */
    settingsChanges: integer("settings_changes").notNull().default(0),
    /** Who has pressed REMATCH since the current match ended. */
    p1Rematch: boolean("p1_rematch").notNull().default(false),
    p2Rematch: boolean("p2_rematch").notNull().default(false),
    /** Who has left the room (MENU, or gone from Ably presence). Leaving before a match is won loses it. */
    p1Left: boolean("p1_left").notNull().default(false),
    p2Left: boolean("p2_left").notNull().default(false),
    createdAt: createdAt(),
    joinedAt: timestamp("joined_at"),
    expiresAt: timestamp("expires_at").notNull(),
    /** When FIND OPPONENT made the room, while it waits for a stranger (an open room); null once PLAYER 2 sits or it closes, and for a room made by CREATE ROOM. */
    openSince: timestamp("open_since"),
    /** Made by FIND OPPONENT, so its matches (rematches too) are rated matches (#398). */
    matchmade: boolean("matchmade").notNull().default(false),
  },
  (t) => [
    index("versus_room_code_idx").on(t.code, t.expiresAt),
    index("versus_room_open_idx")
      .on(t.packId, t.openSince)
      .where(sql`${t.openSince} is not null`),
  ],
);

/**
 * One versus round. The server writes its winner only while none is set, in
 * one statement, so the first right answer to arrive wins (ADR 0012).
 */
export const versusRound = pgTable(
  "versus_round",
  {
    roomId: uuid("room_id")
      .notNull()
      .references(() => versusRoom.id, { onDelete: "cascade" }),
    /** 1 for the first round. */
    n: integer("n").notNull(),
    /**
     * The prompt dealt: a word (Word Strike's prompt is the word itself) or a
     * gap sentence. The column keeps its first name, so code already running
     * keeps working when the migration lands.
     */
    promptId: text("item_id").notNull(),
    /**
     * The game and direction the round was dealt with, so a finished match's
     * rounds stay as played after PLAYER 1 changes the room's at game over.
     * The migration filled them from the room for rounds dealt before; null
     * only for a round the code live before the deploy dealt: it takes the room's.
     */
    minigame: text("minigame", { enum: VERSUS_MINIGAME_IDS }),
    direction: text("direction", { enum: DIRECTIONS }),
    fuseMs: integer("fuse_ms").notNull(),
    startsAt: timestamp("starts_at").notNull(),
    /** Answers count until here: startsAt plus the fuse. */
    deadline: timestamp("deadline").notNull(),
    /**
     * Null while open; correct (someone won), wrong (both answered wrong) or
     * timeout (nobody right in time). A Matching pairs board ends correct once
     * a player has enough pairs or all are claimed, or timeout when its fuse
     * runs out; either way the winner has more pairs, and none is a draw.
     */
    outcome: text("outcome", { enum: OUTCOMES }),
    winner: text("winner", { enum: SEATS }),
    /**
     * What each player answered; one answer each per round. Set means out of
     * the round. On a Matching pairs board, when the player's last wrong pair
     * stops holding them off the board (an ISO time).
     */
    p1Given: text("p1_given"),
    p2Given: text("p2_given"),
    /** Matching pairs: the word ids of the pairs each player claimed on the shared board, in order; null before the first. */
    p1Pairs: text("p1_pairs").array(),
    p2Pairs: text("p2_pairs").array(),
    /** Typing race: each player's finished words as typed, in order; null before the first. The server judges them against the dealt text. */
    p1Typed: text("p1_typed").array(),
    p2Typed: text("p2_typed").array(),
    resolvedAt: timestamp("resolved_at"),
  },
  (t) => [primaryKey({ columns: [t.roomId, t.n] })],
);

/**
 * One finished versus match, written once when it is won (hearts or left)
 * or drawn (a Typing race tie), for the versus record. Kept after its room is deleted, so it names the
 * room only by id. A match nobody won (both left together) isn't recorded.
 */
export const versusMatch = pgTable(
  "versus_match",
  {
    roomId: uuid("room_id").notNull(),
    /** The room's match number: 1, then one more per rematch. */
    match: integer("match").notNull(),
    minigame: text("minigame", { enum: VERSUS_MINIGAME_IDS }).notNull(),
    /** Null for a guest, or once the account is deleted. */
    p1UserId: seatUserId("p1_user_id"),
    /** The name the room showed; null for a guest. */
    p1Name: text("p1_name"),
    p2UserId: seatUserId("p2_user_id"),
    p2Name: text("p2_name"),
    /** Null only for a draw: a Typing race tie. */
    winner: text("winner", { enum: SEATS }),
    reason: text("reason", { enum: MATCH_ENDS }).notNull(),
    p1Hearts: integer("p1_hearts").notNull(),
    p2Hearts: integer("p2_hearts").notNull(),
    endedAt: timestamp("ended_at").notNull(),
  },
  (t) => [
    primaryKey({ columns: [t.roomId, t.match] }),
    index("versus_match_p1_user_idx").on(t.p1UserId, t.endedAt),
    index("versus_match_p2_user_idx").on(t.p2UserId, t.endedAt),
  ],
);

/**
 * An account's Versus rating in one pack (#398): Elo, moved only by rated
 * matches, in the same statement that records the match. No row is the start
 * rating (`VERSUS_RATING.start`).
 */
export const versusRating = pgTable(
  "versus_rating",
  {
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    packId: text("pack_id").notNull(),
    rating: integer("rating").notNull(),
    /** Rated matches counted into the rating; K falls once it passes `VERSUS_RATING.newMatches`. */
    matches: integer("matches").notNull(),
    updatedAt: updatedAt(),
  },
  (t) => [primaryKey({ columns: [t.userId, t.packId] })],
);

/**
 * Arena ratings (#418): an account's player rating in one pack's Arena, an
 * Elo rating moved by each finished Arena match. An account with no row
 * there is on `ARENA.startRating`.
 */
export const arenaRating = pgTable(
  "arena_rating",
  {
    userId: userId(),
    packId: text("pack_id").notNull(),
    rating: integer("rating").notNull(),
    /** Arena matches finished in the pack; K falls once it reaches `ARENA.newMatches`. */
    matches: integer("matches").notNull(),
    updatedAt: updatedAt(),
  },
  (t) => [primaryKey({ columns: [t.userId, t.packId] })],
);

/**
 * One Arena match (#418): two accounts, each playing their own pack. FIND
 * OPPONENT makes the row with PLAYER 1 only, waiting in matchmaking
 * (`searchSince` set); a searcher near in rating takes PLAYER 2's seat. The
 * result (ratings after, hearts, winner, how it ended) is written once,
 * when it ends.
 */
export const arenaMatch = pgTable(
  "arena_match",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    p1UserId: seatUserId("p1_user_id"),
    p1PackId: text("p1_pack_id").notNull(),
    p1RatingBefore: integer("p1_rating_before").notNull(),
    p1RatingAfter: integer("p1_rating_after"),
    /** Null while PLAYER 1 waits in matchmaking. */
    p2UserId: seatUserId("p2_user_id"),
    p2PackId: text("p2_pack_id"),
    p2RatingBefore: integer("p2_rating_before"),
    p2RatingAfter: integer("p2_rating_after"),
    /** Hearts left when it ended; null while it is on (the challenges' outcomes count them). */
    p1Hearts: integer("p1_hearts"),
    p2Hearts: integer("p2_hearts"),
    winner: text("winner", { enum: SEATS }),
    reason: text("reason", { enum: ARENA_ENDS }),
    createdAt: createdAt(),
    /** When PLAYER 1 pressed FIND OPPONENT, while the match waits for a rival; null once PLAYER 2 sits or PLAYER 1 cancels. */
    searchSince: timestamp("search_since"),
    /** Who has pressed REMATCH since it ended. */
    p1Rematch: boolean("p1_rematch").notNull().default(false),
    p2Rematch: boolean("p2_rematch").notNull().default(false),
    /** The match a REMATCH started, once both pressed it. */
    rematchId: uuid("rematch_id"),
    endedAt: timestamp("ended_at"),
    /** Attacks each player sent (#515), how many of those the rival cancelled, and how many landed; written when the match ends. */
    p1AttacksSent: integer("p1_attacks_sent").notNull().default(0),
    p1AttacksCancelled: integer("p1_attacks_cancelled").notNull().default(0),
    p1AttacksLanded: integer("p1_attacks_landed").notNull().default(0),
    p2AttacksSent: integer("p2_attacks_sent").notNull().default(0),
    p2AttacksCancelled: integer("p2_attacks_cancelled").notNull().default(0),
    p2AttacksLanded: integer("p2_attacks_landed").notNull().default(0),
  },
  (t) => [
    index("arena_match_search_idx")
      .on(t.searchSince)
      .where(sql`${t.searchSince} is not null`),
    index("arena_match_p1_user_idx").on(t.p1UserId, t.endedAt),
    index("arena_match_p2_user_idx").on(t.p2UserId, t.endedAt),
  ],
);

/**
 * One challenge dealt to one player in an Arena match, from their own pack:
 * private to them. The server judges it once, in one statement, while its
 * outcome is null.
 */
export const arenaRound = pgTable(
  "arena_round",
  {
    matchId: uuid("match_id")
      .notNull()
      .references(() => arenaMatch.id, { onDelete: "cascade" }),
    seat: text("seat", { enum: SEATS }).notNull(),
    /** 1 for the player's first challenge. */
    n: integer("n").notNull(),
    minigame: text("minigame", { enum: ARENA_MINIGAME_IDS }).notNull(),
    /** The word or gap sentence asked; a matching board's word ids, joined with commas. */
    promptId: text("prompt_id").notNull(),
    promptKind: text("prompt_kind", { enum: PROMPT_KINDS }).notNull(),
    fuseMs: integer("fuse_ms").notNull(),
    startsAt: timestamp("starts_at").notNull(),
    /** Answers count until here (plus `ARENA.graceMs`): startsAt plus the fuse. */
    deadline: timestamp("deadline").notNull(),
    /** Null while open. */
    outcome: text("outcome", { enum: OUTCOMES }),
    /** What the player answered; null on a timeout. On a matching board, the wrong pair. */
    given: text("given"),
    /** A matching board's pairs claimed so far, by word id; null before the first. */
    pairs: text("pairs").array(),
    resolvedAt: timestamp("resolved_at"),
    /** The challenge's rating when it was dealt (#515), for charge's hard bonus; null on challenges dealt before. */
    rating: integer("rating"),
    /** The attacks that landed on this challenge (#515); null or empty when none did. */
    attacks: text("attacks", { enum: ARENA_ATTACKS }).array(),
  },
  (t) => [primaryKey({ columns: [t.matchId, t.seat, t.n] })],
);
