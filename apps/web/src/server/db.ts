import { neon, neonConfig } from "@neondatabase/serverless";
import { drizzle } from "drizzle-orm/neon-http";

import { localProxyEndpoint } from "./localProxy";
import * as schema from "./schema";

import "server-only";

function connect() {
  const url = process.env.DATABASE_URL;

  if (!url) {
    throw new Error("DATABASE_URL is not set. See README: Accounts.");
  }

  const local = localProxyEndpoint(url);

  // Only the browser tests' local database; Neon's cloud keeps its own endpoint.
  if (local) {
    neonConfig.fetchEndpoint = local;

    // The local proxy reuses Postgres connections only when asked; without it every query opens a new one, seconds apiece on a busy CI runner (#627).
    neonConfig.fetchFunction = (input: string, init: RequestInit) => {
      const headers = new Headers(init.headers);

      headers.set("Neon-Pool-Opt-In", "true");

      return fetch(input, { ...init, headers });
    };
  }

  return drizzle(neon(url), { schema });
}

let instance: ReturnType<typeof connect> | undefined;

/** The database, connected on first use so builds don't need DATABASE_URL. */
export function getDb() {
  instance ??= connect();

  return instance;
}
