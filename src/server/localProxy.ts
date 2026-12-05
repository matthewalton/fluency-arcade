/**
 * The browser tests' throwaway database (ADR 0021): a Postgres container
 * behind Neon's local HTTP proxy, never a Neon branch or prod. The app's Neon
 * HTTP driver reaches it through the proxy; every other database URL keeps
 * Neon's own endpoint. No `server-only`: `pnpm test:e2e` migrates it too.
 */

/** Resolves to 127.0.0.1 in public DNS, so it names the local machine without a hosts entry. */
const HOST = "db.localtest.me";

export const TEST_DATABASE_URL = `postgresql://postgres:postgres@${HOST}:5432/main`;

/** Where the Neon HTTP driver sends queries for `url`: the local proxy for the test database, or null for Neon's own endpoint. */
export function localProxyEndpoint(url: string) {
  if (!URL.canParse(url) || new URL(url).hostname !== HOST) {
    return null;
  }

  return `http://${HOST}:4444/sql`;
}
