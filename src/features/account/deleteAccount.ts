/**
 * Why an account delete, or a sign-in method's unlink, didn't happen. Better
 * Auth refuses both from a session signed in more than a day ago (its
 * fresh-session check), so the player signs in again first; anything else is
 * a plain failure.
 */
export type DeleteFailure = "signInAgain" | "failed";

/** The failure for Better Auth's error code; undefined when it gave none. */
export const deleteFailureOf = (code: string | undefined): DeleteFailure =>
  code === "SESSION_EXPIRED" ? "signInAgain" : "failed";
