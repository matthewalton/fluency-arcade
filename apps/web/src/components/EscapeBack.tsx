"use client";

import { useRouter } from "next/navigation";

import { useEscape } from "@/lib/useEscape";

/**
 * Escape goes to `href`, like the BACK beside it, unless a menu or dialog is
 * open (it closes that instead) or the player is typing. Renders nothing.
 */
export function EscapeBack({ href }: { href: string }) {
  const router = useRouter();

  useEscape(() => router.push(href));

  return null;
}
