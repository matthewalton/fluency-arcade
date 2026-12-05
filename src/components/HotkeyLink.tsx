"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { type ComponentProps, useEffect } from "react";

import { keyOwnedElsewhere } from "@/lib/keys";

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

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key.toLowerCase() !== hotkey || e.repeat || keyOwnedElsewhere(e)) {
        return;
      }

      e.preventDefault();
      router.push(href);
    };

    window.addEventListener("keydown", onKey);

    return () => window.removeEventListener("keydown", onKey);
  }, [router, hotkey, href]);

  return <Link href={href} {...props} />;
}
