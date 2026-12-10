"use server";

import { listPacks } from "@fluency-arcade/core/packs/index";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";

import { hubPath } from "@/features/account/resetReturn";
import { PACK_COOKIE } from "@/features/language/packCookie";

/** How long the choice is kept: a year, renewed each time the player picks a language. */
const YEAR_S = 365 * 24 * 60 * 60;

const packIdSchema = z
  .string()
  .refine((id) => listPacks().some((p) => p.id === id), "Unknown pack");

/**
 * Remembers the language pack the player picked in the `wd-pack` cookie
 * (ADR 0011). Setting it re-renders the page, now in that pack. The browser
 * never reads it, so it is HttpOnly.
 */
export async function choosePack(id: unknown): Promise<void> {
  (await cookies()).set(PACK_COOKIE, packIdSchema.parse(id), {
    maxAge: YEAR_S,
    path: "/",
    sameSite: "lax",
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
  });
}

/**
 * The language step's CONTINUE and a language page's PLAY: choose the pack
 * and open the hub, keeping a reset link's return from `search`, the
 * browser's query (only those parameters pass, `hubPath`).
 */
export async function enterHub(id: unknown, search?: unknown): Promise<never> {
  await choosePack(id);
  redirect(hubPath(search));
}
