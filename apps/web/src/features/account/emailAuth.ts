import {
  afterEmailRequest,
  EMAIL_ACCOUNT_NAME,
  type EmailMode,
  type EmailPanel,
} from "@fluency-arcade/core/features/account/emailPanel";

import { authClient } from "./authClient";
import { RESET_PATH } from "./resetReturn";

/** The confirm link signs in and lands here: the hub. */
const CONFIRMED_PATH = "/";

/** A field of the email form, "" when missing. */
function field(form: FormData, name: string): string {
  const value = form.get(name);

  return typeof value === "string" ? value : "";
}

/** Better Auth's call for the form in `mode`; its error comes back in `error`, not thrown. */
function send(mode: EmailMode, form: FormData, token: string | null) {
  const email = field(form, "email");
  const password = field(form, "password");

  switch (mode) {
    case "signIn":
      return authClient.signIn.email({
        email,
        password,
        callbackURL: CONFIRMED_PATH,
      });
    case "signUp":
      return authClient.signUp.email({
        email,
        password,
        name: EMAIL_ACCOUNT_NAME,
        callbackURL: CONFIRMED_PATH,
      });
    case "forgot":
      return authClient.requestPasswordReset({ email, redirectTo: RESET_PATH });
    case "reset":
      return authClient.resetPassword({
        newPassword: password,
        token: token ?? "",
      });
  }
}

/**
 * Sends the email form in `mode` (`token` is the reset link's) and returns
 * the panel's next state; `{ mode: "signIn", notice: null }` means signed in.
 */
export async function emailRequest(
  mode: EmailMode,
  form: FormData,
  token: string | null,
): Promise<EmailPanel> {
  try {
    const { error } = await send(mode, form, token);

    return afterEmailRequest(mode, error ? (error.code ?? undefined) : null);
  } catch (error) {
    // Offline, or the server can't be reached: the panel says it didn't work.
    console.error(error);

    return afterEmailRequest(mode, undefined);
  }
}
