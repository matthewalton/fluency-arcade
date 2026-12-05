"use server";

import { eq } from "drizzle-orm";
import { updateTag } from "next/cache";
import { redirect } from "next/navigation";

import { fitsPlayerLang } from "@/features/language/playerLang";
import { readChosenPack } from "@/features/language/server/chosenPack";
import { hasInterfaceText } from "@/i18n/interfaceLang";

import { currentUserId } from "../../../server/auth";
import { USER_TAG } from "../../../server/data/user";
import { getDb } from "../../../server/db";
import { user } from "../../../server/schema";

/**
 * Save the signed-in account's **player language** (the I SPEAK dialog).
 * False when it wasn't saved: not a player language, or signed out. Saved,
 * the account read with each page updates; if the chosen pack isn't taught
 * from the new language, the player goes to the language step to pick a
 * course for it.
 */
export async function changePlayerLang(input: unknown): Promise<boolean> {
  if (typeof input !== "string" || !hasInterfaceText(input)) {
    return false;
  }

  const userId = await currentUserId();

  if (!userId) {
    return false;
  }

  await getDb()
    .update(user)
    .set({ playerLang: input })
    .where(eq(user.id, userId));
  updateTag(USER_TAG);

  if (!fitsPlayerLang(await readChosenPack(), input)) {
    redirect("/language");
  }

  return true;
}
