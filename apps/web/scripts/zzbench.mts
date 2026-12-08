import { neon, neonConfig } from "@neondatabase/serverless";
import { localProxyEndpoint, TEST_DATABASE_URL } from "../src/server/localProxy.ts";

neonConfig.fetchEndpoint = localProxyEndpoint(TEST_DATABASE_URL) ?? "";
const sql = neon(TEST_DATABASE_URL);
for (;;) { try { await sql`select 1`; break; } catch { await new Promise((r) => setTimeout(r, 500)); } }
const sessions = async () => Number((await sql`select sessions from pg_stat_database where datname = 'main'`)[0].sessions);

async function bench(label: string, pooled: boolean, parallel: number) {
  neonConfig.fetchFunction = pooled
    ? (input: string, init: RequestInit) => { const h = new Headers(init.headers); h.set("Neon-Pool-Opt-In", "true"); return fetch(input, { ...init, headers: h }); }
    : undefined;
  const s0 = await sessions(); const t0 = performance.now();
  await Promise.all(Array.from({ length: parallel }, async () => { for (let i = 0; i < 40; i++) await sql`select 1`; }));
  const ms = performance.now() - t0; const s1 = await sessions();
  console.log(`${label}: ${(ms / 40).toFixed(1)} ms per query (x${parallel} parallel), ${s1 - s0} new Postgres sessions for ${40 * parallel} queries`);
}
for (const p of [1, 8]) { await bench("unpooled", false, p); await bench("pooled  ", true, p); }
neonConfig.fetchFunction = undefined;
await sql.transaction([sql`set local scram_iterations = 1`, sql`alter role postgres password 'postgres'`]);
console.log("scram_iterations = 1 now");
for (const p of [1, 8]) { await bench("unpooled", false, p); await bench("pooled  ", true, p); }
