import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { customSession } from "better-auth/plugins";
import { headers } from "next/headers";

import { linkedProviders, type ProviderId, PROVIDERS } from "@/lib/providers";

import { getDb } from "./db";
import * as schema from "./schema";
import { clearSeatNames } from "./versusRoom";

import "server-only";

const ENV_PREFIX: Record<ProviderId, string> = {
  google: "GOOGLE",
  github: "GITHUB",
  discord: "DISCORD",
};

/** Providers whose client id and secret are set; the rest are left out. */
function socialProviders() {
  const out: Partial<
    Record<ProviderId, { clientId: string; clientSecret: string }>
  > = {};

  for (const id of PROVIDERS) {
    const clientId = process.env[`${ENV_PREFIX[id]}_CLIENT_ID`];
    const clientSecret = process.env[`${ENV_PREFIX[id]}_CLIENT_SECRET`];

    if (clientId && clientSecret) {
      out[id] = { clientId, clientSecret };
    }
  }

  return out;
}

function create() {
  return betterAuth({
    database: drizzleAdapter(getDb(), { provider: "pg", schema }),
    socialProviders: socialProviders(),
    // Session reads trust a signed copy of the session in a cookie for up to
    // 5 minutes instead of asking the database each time, so a revoked
    // session can last that long on a device (#238).
    session: { cookieCache: { enabled: true, maxAge: 5 * 60 } },
    // Signing in with a second provider that has the same verified email
    // joins the existing account instead of making a new one. A signed-in
    // player can also link a provider with a different email from the account
    // menu; one that already has its own user is refused (ADR 0006).
    account: {
      accountLinking: {
        enabled: true,
        trustedProviders: [...PROVIDERS],
        allowDifferentEmails: true,
      },
    },
    // A player deletes their own account from the account menu. Its rows go
    // with it by cascade (versus seats keep the match with no user), and its
    // name is cleared from those seats first. Better Auth's fresh-session
    // check stays on: a session over a day old signs in again before deleting.
    // The names are cleared in their own batch, as the ids are gone after the
    // delete; if the delete itself then fails, the seats stay nameless.
    user: {
      deleteUser: {
        enabled: true,
        beforeDelete: (user) => clearSeatNames(user.id),
      },
    },
    // The browser's session carries the account's linked sign-in methods, so
    // the account menu opens fully drawn. That read looks them up on every
    // call, cached or not, so the list is fresh straight after linking a
    // provider. Server actions read the session through `auth.api` with no
    // request and need only the user, so they skip the lookup and the cookie
    // cache spares them the database (#238).
    plugins: [
      customSession(async ({ user, session }, ctx) => {
        if (!ctx.request) {
          return { user, session, providers: undefined };
        }

        const accounts = await ctx.context.internalAdapter.findAccounts(
          user.id,
        );

        return {
          user,
          session,
          providers: linkedProviders(accounts.map((acc) => acc.providerId)),
        };
      }),
    ],
  });
}

/** The server's Better Auth, as the browser client infers its session type from it. */
export type Auth = ReturnType<typeof create>;

let instance: Auth | undefined;

/** Better Auth, created on first use so builds don't need the database. */
export function getAuth() {
  instance ??= create();

  return instance;
}

/** The signed-in user's id for this request, or null for a guest. */
export async function currentUserId(): Promise<string | null> {
  const session = await getAuth().api.getSession({ headers: await headers() });

  return session?.user.id ?? null;
}
