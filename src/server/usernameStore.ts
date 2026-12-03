import { and, eq, isNull, sql } from "drizzle-orm";

import { getDb } from "./db";
import { isDuplicate } from "./dbErrors";
import { user } from "./schema";
import { generateUsername } from "./usernames";

import "server-only";

/** Whether no account has this username, ignoring case (the unique index's rule). */
async function isUsernameFree(username: string): Promise<boolean> {
  const rows = await getDb()
    .select({ id: user.id })
    .from(user)
    .where(eq(sql`lower(${user.username})`, username.toLowerCase()))
    .limit(1);

  return rows.length === 0;
}

/** A free username for a new account, made from its name (Better Auth's user-create hook). */
export function newUsername(name: string): Promise<string> {
  return generateUsername(name, isUsernameFree);
}

/**
 * Gives an account made before usernames its first one, on its first read
 * that finds none: one conditional update per try, so two reads at the same
 * time keep whichever name landed first, and both return that one.
 */
export async function giveUsername(
  userId: string,
  name: string,
): Promise<string> {
  const db = getDb();
  const claim = async (candidate: string) => {
    try {
      await db
        .update(user)
        .set({ username: candidate })
        .where(and(eq(user.id, userId), isNull(user.username)));

      return true;
    } catch (error) {
      if (isDuplicate(error)) {
        return false;
      }

      throw error;
    }
  };
  const generated = await generateUsername(name, claim);
  const after = await db
    .select({ username: user.username })
    .from(user)
    .where(eq(user.id, userId));

  return after.at(0)?.username ?? generated;
}

/** Give the account this username: false if another account has it, ignoring case. */
export async function saveUsername(
  userId: string,
  username: string,
): Promise<boolean> {
  try {
    await getDb().update(user).set({ username }).where(eq(user.id, userId));

    return true;
  } catch (error) {
    if (isDuplicate(error)) {
      return false;
    }

    throw error;
  }
}
