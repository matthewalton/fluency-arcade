"use server";

import { updateTag } from "next/cache";

import { currentUserId } from "../../../server/auth";
import { USER_TAG } from "../../../server/data/user";
import { checkUsername, type UsernameProblem } from "./usernames";
import { saveUsername } from "./usernameStore";

/** Why a username wasn't saved: a rule it breaks, or `failed` (signed out, or the save itself). */
export type UsernameFailure = UsernameProblem | "failed";

/**
 * Change the signed-in account's username, checked against every rule.
 * Null once saved, which updates the account read with each page at once;
 * else why not.
 */
export async function changeUsername(
  input: unknown,
): Promise<UsernameFailure | null> {
  const checked = checkUsername(input);

  if (!checked.ok) {
    return checked.problem;
  }

  const userId = await currentUserId();

  if (!userId) {
    return "failed";
  }

  if (!(await saveUsername(userId, checked.username))) {
    return "taken";
  }

  updateTag(USER_TAG);

  return null;
}
