"use client";

import { useCallback, useEffect, useState } from "react";

import { loadAccountBests } from "@/server/progress";

import { authClient } from "./authClient";
import { type DeleteFailure, deleteFailureOf } from "./deleteAccount";
import {
  setAccountProgress,
  setGuestProgress,
  setSignedInProgress,
} from "./progress";
import { type ProviderId, PROVIDERS } from "./providers";

type AccountUser = {
  id: string;
  name: string;
  /** The sign-in methods linked to the account, in the sign-in panel's order. */
  providers: ProviderId[];
};

/** How a provider link went, read from the URL the link redirect returns to. */
export type LinkResult = {
  provider: ProviderId;
  error: "taken" | "failed" | null;
};

/** Query parameter the link redirect returns with; Better Auth adds `error` on failure. */
const LINK_PARAM = "link";

const isProvider = (id: string | null): id is ProviderId =>
  id != null && (PROVIDERS as readonly string[]).includes(id);

let linkReturn: LinkResult | null | undefined;

/**
 * The link result in the address bar, read once per page load. Null on the
 * server (the pages are static) and when there is none.
 */
function readLinkResult(): LinkResult | null {
  if (typeof window === "undefined") {
    return null;
  }

  if (linkReturn !== undefined) {
    return linkReturn;
  }

  const params = new URLSearchParams(window.location.search);
  const provider = params.get(LINK_PARAM);
  const error = params.get("error");

  linkReturn = !isProvider(provider)
    ? null
    : {
        provider,
        error: !error
          ? null
          : error === "account_already_linked_to_different_user"
            ? "taken"
            : "failed",
      };

  return linkReturn;
}

/** Take the link result's parameters out of the address bar. */
function stripLinkParams() {
  const url = new URL(window.location.href);

  if (!url.searchParams.has(LINK_PARAM)) {
    return;
  }

  for (const key of [LINK_PARAM, "error", "error_description"]) {
    url.searchParams.delete(key);
  }

  window.history.replaceState(window.history.state, "", url);
}

export type Account = {
  /** Null for a guest, and while the session is still loading. */
  user: AccountUser | null;
  pending: boolean;
  /** Set after returning from linking a provider, until the menu is closed. */
  linkResult: LinkResult | null;
  clearLinkResult: () => void;
  signIn: (provider: ProviderId) => Promise<boolean>;
  /** Link another provider to the signed-in account (redirects away on success). */
  linkProvider: (provider: ProviderId) => Promise<boolean>;
  signOut: () => Promise<void>;
  /** Delete the signed-in account and all it keeps, which signs it out: null once gone, else why not. */
  deleteAccount: () => Promise<DeleteFailure | null>;
};

/**
 * The player's account: reads the session in the browser (the page stays
 * static), and loads the account's best scores while signed in; a guest has
 * none (ADR 0008).
 */
export function useAccount(packId: string): Account {
  const { data, isPending } = authClient.useSession();
  const userId = data?.user.id ?? null;
  // Coming back from a provider link: the account menu says how it went.
  // Safe to read on the first render: the menu only shows once the session
  // has loaded, after hydration.
  const [linkResult, setLinkResult] = useState<LinkResult | null>(
    readLinkResult,
  );

  useEffect(stripLinkParams, []);

  useEffect(() => {
    if (isPending) {
      return;
    }

    if (!userId) {
      setGuestProgress();

      return;
    }

    // Signed in: duels and bests are recorded whether or not the bests load.
    setSignedInProgress();
    let live = true;
    const load = async () => {
      try {
        const bests = await loadAccountBests(packId);

        if (live && bests) {
          setAccountProgress(packId, bests);
        }
      } catch {
        // Server unreachable: no best scores show until a reload.
      }
    };

    void load();

    return () => {
      live = false;
    };
  }, [userId, isPending, packId]);

  const signIn = useCallback(async (provider: ProviderId) => {
    // Back to the page the player signed in from (the hub, an area screen or the wordbook).
    const { error } = await authClient.signIn.social({
      provider,
      callbackURL: window.location.pathname,
    });

    return !error;
  }, []);

  const linkProvider = useCallback(async (provider: ProviderId) => {
    setLinkResult(null);
    const back = `/?${LINK_PARAM}=${provider}`;

    try {
      const { error } = await authClient.linkSocial({
        provider,
        callbackURL: back,
        errorCallbackURL: back,
      });

      if (error) {
        setLinkResult({ provider, error: "failed" });
      }

      return !error;
    } catch {
      // Network failure: the same line as a refused link.
      setLinkResult({ provider, error: "failed" });

      return false;
    }
  }, []);

  const clearLinkResult = useCallback(() => setLinkResult(null), []);

  const signOut = useCallback(async () => {
    try {
      await authClient.signOut();
    } catch (error) {
      // Network failure: still signed in, and there is no sign-out error line to show.
      console.error(error);

      return;
    }

    setLinkResult(null);
  }, []);

  const deleteAccount = useCallback(async () => {
    const { error } = await authClient.deleteUser();

    return error ? deleteFailureOf(error.code) : null;
  }, []);

  return {
    user: data?.user
      ? {
          id: data.user.id,
          name: data.user.name,
          providers: data.providers ?? [],
        }
      : null,
    pending: isPending,
    linkResult,
    clearLinkResult,
    signIn,
    linkProvider,
    signOut,
    deleteAccount,
  };
}
