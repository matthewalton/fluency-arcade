"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import type { ComponentProps } from "react";

import { useHotkey } from "@/lib/useHotkey";

/**
 * A link that `hotkey` (one letter, in lower case) opens too, unless the
 * player is typing or a dialog or a menu is open.
 */
export function HotkeyLink({
  hotkey,
  href,
  ...props
}: ComponentProps<typeof Link> & { hotkey: string; href: string }) {
  const router = useRouter();

  useHotkey(hotkey, () => router.push(href));

  return <Link href={href} {...props} />;
}
