/**
 * The browser tests (ADR 0021): starts the throwaway database in Docker (`e2e/compose.yml`),
 * applies the migrations in `drizzle/` to it, runs Playwright against a production build that uses
 * it, and removes the database again, even when a test fails. Never reaches Neon's cloud or prod.
 * Arguments go to Playwright.
 *
 *   pnpm test:e2e
 *   pnpm test:e2e --project=desktop e2e/gauntlet.spec.ts
 */
import { spawnSync } from "node:child_process";
import { join } from "node:path";
import { setTimeout as sleep } from "node:timers/promises";

import { neon, neonConfig } from "@neondatabase/serverless";
import { drizzle } from "drizzle-orm/neon-http";
import { migrate } from "drizzle-orm/neon-http/migrator";

import {
  localProxyEndpoint,
  TEST_DATABASE_URL,
} from "../src/server/localProxy.ts";

const ROOT = join(import.meta.dirname, "..");
const COMPOSE = ["compose", "-f", join(ROOT, "e2e", "compose.yml")];

/** How long the proxy may take to answer after its container starts. */
const PROXY_WAIT_MS = 30_000;

const run = (command: string, args: string[]) =>
  spawnSync(command, args, { stdio: "inherit", cwd: ROOT }).status ?? 1;

/** Waits for the proxy to answer, makes its logins cheap, then applies every migration. */
async function migrateTestDatabase() {
  neonConfig.fetchEndpoint = localProxyEndpoint(TEST_DATABASE_URL) ?? "";
  const sql = neon(TEST_DATABASE_URL);
  const giveUpAt = Date.now() + PROXY_WAIT_MS;

  for (;;) {
    try {
      await sql`SELECT 1`;
      break;
    } catch (error) {
      if (Date.now() > giveUpAt) {
        throw error;
      }

      await sleep(500);
    }
  }

  // The proxy hashes the password for every query, slowly (#627): one round is plenty for a throwaway database.
  await sql.transaction([
    sql`SET LOCAL scram_iterations = 1`,
    sql`ALTER ROLE CURRENT_USER PASSWORD ${sql.unsafe(`'${new URL(TEST_DATABASE_URL).password}'`)}`,
  ]);
  await migrate(drizzle(sql), { migrationsFolder: join(ROOT, "drizzle") });
  console.log("Migrated the test database");
}

if (run("docker", [...COMPOSE, "up", "--detach", "--wait"]) !== 0) {
  console.error("✗ The test database didn't start: is Docker running?");
  process.exit(1);
}

let code = 1;

try {
  await migrateTestDatabase();
  code = run("pnpm", ["exec", "playwright", "test", ...process.argv.slice(2)]);
} finally {
  run("docker", [...COMPOSE, "down", "--volumes"]);
}

process.exit(code);
