import { expoClient, getSetCookie } from "@better-auth/expo/client";
import { inferAdditionalFields } from "better-auth/client/plugins";
import { createAuthClient } from "better-auth/react";
import * as SecureStore from "expo-secure-store";

/** An env value Expo set at build time, or `fallback` when it didn't. */
function envText(value: unknown, fallback: string): string {
  return typeof value === "string" && value !== "" ? value : fallback;
}

/**
 * The server the app signs in to and saves games on: the local web app in
 * development (`.env.development`), the live one in a Release build
 * (`.env.production`) or when neither is set.
 */
export const API_URL = envText(
  process.env.EXPO_PUBLIC_API_URL,
  "https://www.fluencyarcade.com",
);

/** The app's deep link scheme (`scheme` in `app.json`); the server trusts it. */
const SCHEME = "fluencyarcade";

// Dev only: signs the app in as the dev database's Demo Player, with the
// session cookie `pnpm db:demo-account` prints (README: Mobile app).
const devSession = envText(process.env.EXPO_PUBLIC_DEV_SESSION, "");

if (__DEV__ && devSession !== "") {
  SecureStore.setItem(
    `${SCHEME}_cookie`,
    getSetCookie(`better-auth.session_token=${devSession}; Max-Age=604800`),
  );
}

/**
 * Better Auth in the app, through its Expo plugin (ADR 0006): sign-in opens
 * the provider's page in the system browser sheet and comes back to the app,
 * and the session's cookie is kept in the device's secure store, so it
 * survives closing the app.
 */
export const authClient = createAuthClient({
  baseURL: API_URL,
  plugins: [
    expoClient({ scheme: SCHEME, storagePrefix: SCHEME, storage: SecureStore }),
    // The account's username, which the server gives at sign-up.
    inferAdditionalFields({
      user: { username: { type: "string", required: false, input: false } },
    }),
  ],
});

/** Whether a signed-in account is playing; false for a guest and until the stored session is read. */
export function useSignedIn(): boolean {
  return authClient.useSession().data != null;
}
