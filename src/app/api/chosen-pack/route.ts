import {
  readChosenPack,
  writeChosenPack,
} from "@/features/language/server/chosenPack";

/**
 * Renews the `wd-pack` cookie for another year when the player picks the
 * language they already have. A route handler, not a server action: a cookie
 * set in an action empties the browser's router cache, and the cached hub is
 * what that player goes back to (#471). Only the pack already chosen is
 * renewed, so it never switches the pack.
 */
export async function POST(): Promise<Response> {
  const packId = await readChosenPack();

  if (packId != null) {
    await writeChosenPack(packId);
  }

  return new Response(null, { status: 204 });
}
