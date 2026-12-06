import { GAUNTLET_MODES } from "@fluency-arcade/core/config/game";
import { neon, neonConfig } from "@neondatabase/serverless";
import { drizzle } from "drizzle-orm/neon-http";

import {
  localProxyEndpoint,
  TEST_DATABASE_URL,
} from "../../src/server/localProxy";
import { gauntletRun, user } from "../../src/server/schema";
import { PACK } from "./guest";

neonConfig.fetchEndpoint = localProxyEndpoint(TEST_DATABASE_URL) ?? "";
const db = drizzle(neon(TEST_DATABASE_URL));

/** A seeded account's best Gauntlet run in PACK, one per mode. */
export type Leader = {
  mode: (typeof GAUNTLET_MODES)[number];
  username: string;
  rounds: number;
};

export const LEADERS: Leader[] = GAUNTLET_MODES.map((mode, i) => ({
  mode,
  username: `e2e_${mode}`,
  rounds: 20 + i,
}));

/**
 * One account per Gauntlet mode with a run in PACK this week, in the test
 * database, kept if already there (fixed ids). Seeded before any test runs
 * (`e2e/globalSetup.ts`): the server keeps a board's top 10 for minutes,
 * and the hub prefetches the leaderboard, so rows seeded during a run might
 * never show.
 */
export async function seedLeaders() {
  for (const { mode, username, rounds } of LEADERS) {
    const id = `e2e-leader-${mode}`;

    await db
      .insert(user)
      .values({ id, name: username, email: `${id}@example.test`, username })
      .onConflictDoNothing();
    await db
      .insert(gauntletRun)
      .values({
        id: `00000000-0000-4000-8000-${String(rounds).padStart(12, "0")}`,
        userId: id,
        packId: PACK,
        mode,
        rounds,
      })
      .onConflictDoNothing();
  }
}
