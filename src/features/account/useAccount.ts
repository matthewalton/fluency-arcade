"use client";

import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState, useSyncExternalStore } from "react";

import { useScreenAccount } from "@/components/ScreenAccount";
import type { AccountUser } from "@/server/data/user";
import { forgetAccount } from "@/server/session";

import { authClient } from "./authClient";
import { type DeleteFailure, deleteFailureOf } from "./deleteAccount";
import { type ProviderId, PROVIDERS } from "./providers";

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
 * The link result in the address bar, read once per page load. Null when
 * there is none.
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

/** The address bar doesn't change while a page is open. */
const noSubscribe = () => () => {};
const noLink = () => null;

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
  /** Null for a guest. */
  user: AccountUser | null;
  /** Set after returning from linking a provider, until the menu is closed. */
  linkResult: LinkResult | null;
  clearLinkResult: () => void;
  signIn: (provider: ProviderId) => Promise<boolean>;
  /** Link another provider to the signed-in account (redirects away on success). */
  linkProvider: (provider: ProviderId) => Promise<boolean>;
  /** Sign out: false if it didn't work, and the player is still signed in. */
  signOut: () => Promise<boolean>;
  /** Delete the signed-in account and all it keeps, which signs it out: null once gone, else why not. */
  deleteAccount: () => Promise<DeleteFailure | null>;
};

/**
 * The player's account, as the page's Suspense hole read it on the server,
 * and what the player can do with it. After signing out or deleting the
 * account every page renders again on the server, as a guest's.
 */
export function useAccount(): Account {
  const { user } = useScreenAccount();
  const router = useRouter();
  // Coming back from a provider link: the account menu opens and says how it
  // went. The server has no address bar, so the menu opens once hydrated.
  const returned = useSyncExternalStore(noSubscribe, readLinkResult, noLink);
  // Undefined until the menu changes it: until then the link result is the URL's.
  const [changed, setLinkResult] = useState<LinkResult | null | undefined>(
    undefined,
  );
  const linkResult = changed === undefined ? returned : changed;

  useEffect(stripLinkParams, []);

  // Signed out: no page this browser keeps may show the account any more.
  const forget = useCallback(async () => {
    try {
      await forgetAccount();
    } catch (error) {
      // Offline: at least this page renders again as a guest's.
      console.error(error);
      router.refresh();
    }
  }, [router]);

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
      // Better Auth reports a refused sign-out in `error`, not by throwing.
      const { error } = await authClient.signOut();

      if (error) {
        console.error(error);

        return false;
      }
    } catch (error) {
      // Network failure: still signed in; the menu says so.
      console.error(error);

      return false;
    }

    setLinkResult(null);
    await forget();

    return true;
  }, [forget]);

  const deleteAccount = useCallback(async () => {
    const { error } = await authClient.deleteUser();

    if (error) {
      return deleteFailureOf(error.code);
    }

    await forget();

    return null;
  }, [forget]);

  return {
    user,
    linkResult,
    clearLinkResult,
    signIn,
    linkProvider,
    signOut,
    deleteAccount,
  };
}
