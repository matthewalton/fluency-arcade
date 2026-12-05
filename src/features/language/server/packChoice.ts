"use server";

import { redirect } from "next/navigation";
import { z } from "zod";

import {
  readChosenPack,
  writeChosenPack,
} from "@/features/language/server/chosenPack";
import { listPacks } from "@/packs";

const packIdSchema = z
  .string()
  .refine((id) => listPacks().some((p) => p.id === id), "Unknown pack");

/**
 * Remembers the language pack the player picked in the `wd-pack` cookie
 * (ADR 0011). Setting it re-renders the page, now in that pack, and clears
 * every page the browser's router keeps; the pack already chosen leaves the
 * cookie alone, so the cached hub shows at once (#471), and the browser
 * renews it through `/api/chosen-pack` instead. True when the cookie was set.
 */
export async function choosePack(id: unknown): Promise<boolean> {
  const packId = packIdSchema.parse(id);

  if ((await readChosenPack()) === packId) {
    return false;
  }

  await writeChosenPack(packId);

  return true;
}

/**
 * The language step's CONTINUE. A new pack opens the hub from here, in the
 * same request as its cookie; the pack already chosen returns, and the
 * browser opens the hub its router keeps (#471).
 */
export async function continueToHub(id: unknown): Promise<void> {
  if (await choosePack(id)) {
    redirect("/");
  }
}

/** A language page's PLAY, a form that works before hydration: choose the pack and open the hub. */
export async function enterHub(id: unknown): Promise<never> {
  await choosePack(id);
  redirect("/");
}
