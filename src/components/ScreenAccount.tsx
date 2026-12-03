"use client";

import { createContext, type ReactNode, use, useEffect } from "react";

import { shownPackId } from "@/lib/packCookie";
import {
  setAccountProgress,
  setGuestProgress,
  setSignedInProgress,
} from "@/lib/progress";
import type { Screen, ScreenAccount } from "@/server/data/screen";

import { ChosenPackProvider } from "./ChosenPack";

const ScreenAccountContext = createContext<ScreenAccount | null>(null);

/**
 * What a page's Suspense hole read on the server for every screen under it:
 * the chosen pack (ADR 0011) and the player's account, there in the first
 * render. The account's best scores also go to `progress`, which a duel
 * reads when it starts and records new bests through.
 */
export function ScreenProvider({
  packId,
  account,
  children,
}: Screen & { children: ReactNode }) {
  const { user, bests } = account;
  const userId = user?.id ?? null;
  const shown = shownPackId(packId);

  useEffect(() => {
    if (!userId) {
      setGuestProgress();

      return;
    }

    // Signed in: duels and bests are recorded whether or not the bests loaded.
    setSignedInProgress();

    if (bests) {
      setAccountProgress(shown, bests);
    }
  }, [userId, shown, bests]);

  return (
    <ChosenPackProvider packId={packId}>
      <ScreenAccountContext value={account}>{children}</ScreenAccountContext>
    </ChosenPackProvider>
  );
}

/** The player's account as the server read it. Only under a `ScreenProvider`, inside a page's Suspense hole. */
export function useScreenAccount(): ScreenAccount {
  const account = use(ScreenAccountContext);

  if (!account) {
    throw new Error("useScreenAccount needs a ScreenProvider");
  }

  return account;
}
