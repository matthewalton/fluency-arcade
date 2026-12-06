"use client";

import { useSearchParams } from "next/navigation";
import type { ReactNode } from "react";

/**
 * The skeleton for the tab the URL names (`BookSkeleton tab`), both rendered
 * on the server, so BEST's line and tools are in place before its page
 * arrives.
 */
export function TabSkeleton({
  missed,
  best,
}: {
  missed: ReactNode;
  best: ReactNode;
}) {
  return useSearchParams().get("tab") === "best" ? best : missed;
}
