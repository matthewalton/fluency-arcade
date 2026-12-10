"use server";

import { revalidatePath } from "next/cache";

/**
 * After signing in with email, signing out or deleting the account: clears
 * every page this browser's router keeps, so each shows who is signed in
 * now, and renders the current one again.
 */
// eslint-disable-next-line @typescript-eslint/require-await -- a server action is an async function.
export async function renderAccountAgain(): Promise<void> {
  revalidatePath("/", "layout");
}
