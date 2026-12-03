import { useRouter } from "next/navigation";
import { type RefObject, useEffect } from "react";

import { useArrowFocus } from "@/lib/useArrowFocus";

/**
 * The hub's keys: the arrow keys move between the area cards inside `navRef`
 * (a row on a desktop, a column on a phone), and V opens the Versus area,
 * unless typing or a dialog or a menu is open.
 */
export function useHubKeys(navRef: RefObject<HTMLElement | null>) {
  const router = useRouter();

  useArrowFocus(navRef);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (
        e.key.toLowerCase() !== "v" ||
        e.altKey ||
        e.ctrlKey ||
        e.metaKey ||
        e.repeat
      ) {
        return;
      }

      if (
        e.target instanceof Element &&
        e.target.closest('input, textarea, [role="dialog"], [role="menu"]')
      ) {
        return;
      }

      e.preventDefault();
      router.push("/versus");
    };

    window.addEventListener("keydown", onKey);

    return () => window.removeEventListener("keydown", onKey);
  }, [router]);
}
