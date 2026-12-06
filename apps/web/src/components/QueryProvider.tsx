"use client";

import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { type ReactNode, useState } from "react";

/**
 * TanStack Query's cache for the reads the browser makes after the player
 * acts (a Wordbook row's stats). One client per browser tab, made once; it
 * wraps only `children`, so the screens stay server components.
 */
export function QueryProvider({ children }: { children: ReactNode }) {
  const [client] = useState(() => new QueryClient());

  return <QueryClientProvider client={client}>{children}</QueryClientProvider>;
}
