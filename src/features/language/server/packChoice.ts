"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";

import { PACK_COOKIE } from "@/features/language/packCookie";
import { readChosenPack } from "@/features/language/server/chosenPack";
import { listPacks } from "@/packs";

/** How long the choice is kept: a year, renewed each time the player picks another language. */
const YEAR_S = 365 * 24 * 60 * 60;

const packIdSchema = z
  .string()
  .refine((id) => listPacks().some((p) => p.id === id), "Unknown pack");

/**
 * Remembers the language pack the player picked in the `wd-pack` cookie
 * (ADR 0011). Setting it re-renders the page, now in that pack. The browser
 * never reads it, so it is HttpOnly. The pack already chosen leaves the
 * cookie alone: setting a cookie in a server action clears the browser's
 * router cache, and the cached hub is what that player goes back to (#471).
 */
export async function choosePack(id: unknown): Promise<boolean> {
  const packId = packIdSchema.parse(id);

  if ((await readChosenPack()) === packId) {
    return false;
  }

  (await cookies()).set(PACK_COOKIE, packId, {
    maxAge: YEAR_S,
    path: "/",
    sameSite: "lax",
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
  });

  return true;
}

/**
 * The language step's CONTINUE. A new pack opens the hub from here, in the
 * same response as its cookie; the pack already chosen returns, and the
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
