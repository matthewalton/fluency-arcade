"use server";

import { revalidatePath } from "next/cache";

/**
 * After signing out or deleting the account: clears every page this browser's
 * router keeps, so no page shows the account any more, and renders the
 * current one again as a guest's.
 */
// eslint-disable-next-line @typescript-eslint/require-await -- a server action is an async function.
export async function forgetAccount(): Promise<void> {
  revalidatePath("/", "layout");
}
