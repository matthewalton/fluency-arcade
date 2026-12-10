/**
 * The email part of the sign-in panel (web) and sign-in screen (mobile):
 * which state it is in and the one line it shows after a request.
 */

/** SIGN IN, CREATE ACCOUNT, FORGOT PASSWORD? and CHOOSE A NEW PASSWORD (web only, from the reset link). */
const EMAIL_MODES = ["signIn", "signUp", "forgot", "reset"] as const;

export type EmailMode = (typeof EMAIL_MODES)[number];

/** Whether a value, such as a form field the browser sent, names one of the panel's states. */
export function isEmailMode(value: unknown): value is EmailMode {
  return (EMAIL_MODES as readonly unknown[]).includes(value);
}

/** The line under the email form; each is a key of `account.email.notices`. */
export type EmailNotice =
  | "checkEmail"
  | "linkSent"
  | "passwordSaved"
  | "wrong"
  | "confirmFirst"
  | "tooShort"
  | "tooLong"
  | "badEmail"
  | "linkExpired"
  | "failed";

export type EmailPanel = { mode: EmailMode; notice: EmailNotice | null };

/**
 * The name a new email account is given, so the username made from it (as
 * for every account) never shows part of the email. The player changes the
 * username on the account page.
 */
export const EMAIL_ACCOUNT_NAME = "Player";

/**
 * Where FORGOT PASSWORD?'s link sends the browser back to, on the website
 * (from the mobile app too): the hub, which opens the sign-in panel. Better
 * Auth adds `token`, or `error` when the link has run out.
 */
export const RESET_PATH = "/?reset=1";

/** The confirm link signs in on the website and lands here: the hub. */
export const CONFIRMED_PATH = "/";

/** Better Auth's error codes the panel words itself; any other is `failed`. */
const NOTICE_OF_CODE: Partial<Record<string, EmailNotice>> = {
  INVALID_EMAIL_OR_PASSWORD: "wrong",
  // Better Auth sends the confirm link again with this answer.
  EMAIL_NOT_VERIFIED: "confirmFirst",
  PASSWORD_TOO_SHORT: "tooShort",
  PASSWORD_TOO_LONG: "tooLong",
  INVALID_EMAIL: "badEmail",
};

/** Where a request that worked leaves the panel. */
const DONE: Record<EmailMode, EmailPanel> = {
  signIn: { mode: "signIn", notice: null },
  // Better Auth answers an email that already has an account the same way,
  // so nobody can test which emails have one (its owner gets an email).
  signUp: { mode: "signUp", notice: "checkEmail" },
  // Also for an email with no account: the line gives no hint either way.
  forgot: { mode: "forgot", notice: "linkSent" },
  // Better Auth's reset makes no session: the player signs in with it.
  reset: { mode: "signIn", notice: "passwordSaved" },
};

/**
 * What the panel shows after a request in `mode`: `code` is null when it
 * worked, else Better Auth's error code (undefined when the server wasn't
 * reached).
 */
export function afterEmailRequest(
  mode: EmailMode,
  code: string | null | undefined,
): EmailPanel {
  if (code === null) {
    return DONE[mode];
  }

  if (code === "INVALID_TOKEN") {
    return { mode: "forgot", notice: "linkExpired" };
  }

  return {
    mode,
    notice: (code === undefined ? undefined : NOTICE_OF_CODE[code]) ?? "failed",
  };
}

const GOOD_NEWS: readonly EmailNotice[] = [
  "checkEmail",
  "linkSent",
  "passwordSaved",
];

/** Whether the line is a problem (shown as an alert) rather than good news. */
export function isProblem(notice: EmailNotice): boolean {
  return !GOOD_NEWS.includes(notice);
}
