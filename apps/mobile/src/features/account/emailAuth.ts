import {
  afterEmailRequest,
  CONFIRMED_PATH,
  EMAIL_ACCOUNT_NAME,
  type EmailPanel,
  RESET_PATH,
} from "@fluency-arcade/core/features/account/emailPanel";

import { API_URL, authClient } from "./authClient";

/** The modes the app's sign-in screen has; CHOOSE A NEW PASSWORD is the website's. */
export type AppEmailMode = "signIn" | "signUp" | "forgot";

// The emails' links open the website, so they are full addresses: the Expo
// plugin would turn a path into a link back into the app.
const CONFIRMED_URL = `${API_URL}${CONFIRMED_PATH}`;
const RESET_URL = `${API_URL}${RESET_PATH}`;

/** Better Auth's call for the form in `mode`; its error comes back in `error`, not thrown. */
function send(mode: AppEmailMode, email: string, password: string) {
  switch (mode) {
    case "signIn":
      // No callbackURL: with one, Better Auth answers with a redirect, which
      // the Expo plugin opens in a browser sheet. A confirm link sent again
      // goes to the website's root, the hub.
      return authClient.signIn.email({ email, password });
    case "signUp":
      return authClient.signUp.email({
        email,
        password,
        name: EMAIL_ACCOUNT_NAME,
        callbackURL: CONFIRMED_URL,
      });
    case "forgot":
      return authClient.requestPasswordReset({ email, redirectTo: RESET_URL });
  }
}

/**
 * Sends the email form in `mode` and returns the screen's next state. Once
 * signed in, the Expo plugin keeps the session and the protected routes open
 * the first screen.
 */
export async function emailRequest(
  mode: AppEmailMode,
  email: string,
  password: string,
): Promise<EmailPanel> {
  try {
    const { error } = await send(mode, email.trim(), password);

    return afterEmailRequest(mode, error ? (error.code ?? undefined) : null);
  } catch {
    // Offline, or the server can't be reached: the screen says it didn't work.
    return afterEmailRequest(mode, undefined);
  }
}
