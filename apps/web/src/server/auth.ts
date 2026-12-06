import { expo } from "@better-auth/expo";
import {
  type ProviderId,
  PROVIDERS,
} from "@fluency-arcade/core/features/account/providers";
import * as Sentry from "@sentry/nextjs";
import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { headers } from "next/headers";

import { giveUsername } from "../features/account/server/usernameStore";
import { clearSeatNames } from "../features/versus/server/versusRoom";
import { getDb } from "./db";
import * as schema from "./schema";

import "server-only";

/** The mobile app's deep link scheme (`scheme` in `apps/mobile/app.json`). */
const APP_SCHEME = "fluencyarcade://";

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
    // The mobile app signs in through Better Auth's Expo plugin: the provider's
    // page opens in the system browser sheet and comes back to the app's
    // scheme, and the app sends the same session cookie from its secure
    // store (ADR 0006). The OAuth callback stays this server's.
    plugins: [expo()],
    trustedOrigins: [APP_SCHEME],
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
    // A player deletes their own account from the account page. Its rows go
    // with it by cascade (versus seats keep the match with no user), and its
    // name is cleared from those seats first. Better Auth's fresh-session
    // check stays on: a session over a day old signs in again before deleting.
    // The names are cleared in their own batch, as the ids are gone after the
    // delete; if the delete itself then fails, the seats stay nameless.
    user: {
      // The username: given at sign-up by the hook below and changed through
      // our own server action (its rules), never by Better Auth's endpoints.
      additionalFields: {
        username: { type: "string", required: false, input: false },
      },
      deleteUser: {
        enabled: true,
        beforeDelete: (user) => clearSeatNames(user.id),
      },
    },
    // Every new account is given a username made from its name (#364),
    // just after its row is made: the conditional update retries on a clash,
    // so two sign-ups drawing the same name can't fail.
    databaseHooks: {
      user: {
        create: {
          after: async (user) => {
            try {
              await giveUsername(user.id, user.name);
            } catch (error) {
              // Sign-up still succeeds; the account's first read gives it one instead.
              console.error("No username at sign-up", error);
            }
          },
        },
      },
    },
  });
}

type Auth = ReturnType<typeof create>;

let instance: Auth | undefined;

/** Better Auth, created on first use so builds don't need the database. */
export function getAuth() {
  instance ??= create();

  return instance;
}

/** The signed-in user's id for this request, or null for a guest. The request's Sentry events carry it (ADR 0020). */
export async function currentUserId(): Promise<string | null> {
  const session = await getAuth().api.getSession({ headers: await headers() });
  const id = session?.user.id ?? null;

  Sentry.setUser(id === null ? null : { id });

  return id;
}
