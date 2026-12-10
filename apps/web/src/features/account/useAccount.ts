import {
  type ProviderId,
  PROVIDERS,
} from "@fluency-arcade/core/features/account/providers";
import { useRouter } from "next/navigation";
import { useEffect, useState, useSyncExternalStore } from "react";

import { useScreenAccount } from "@/components/ScreenAccount";
import type { AccountUser } from "@/server/data/user";
import { renderAccountAgain } from "@/server/session";

import { authClient } from "./authClient";
import {
  type FreshSessionFailure,
  freshSessionFailureOf,
} from "./deleteAccount";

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
  /** Set after returning to the account page from linking a provider, until the next link. */
  linkResult: LinkResult | null;
  signIn: (provider: ProviderId) => Promise<boolean>;
  /** Signed in with email on this page: it renders again as the account's. */
  showSignedIn: () => Promise<void>;
  /** Link another provider to the signed-in account (redirects away on success). */
  linkProvider: (provider: ProviderId) => Promise<boolean>;
  /** Sign out: false if it didn't work, and the player is still signed in. */
  signOut: () => Promise<boolean>;
  /** Delete the signed-in account and all it keeps, which signs it out: null once gone, else why not. */
  deleteAccount: () => Promise<FreshSessionFailure | null>;
};

/**
 * The player's account, as the page's Suspense hole read it on the server,
 * and what the player can do with it. After signing out or deleting the
 * account every page renders again on the server, as a guest's.
 */
export function useAccount(): Account {
  const { user } = useScreenAccount();
  const router = useRouter();
  // Coming back to the account page from a provider link: it says how it
  // went. The server has no address bar, so the line shows once hydrated.
  const returned = useSyncExternalStore(noSubscribe, readLinkResult, noLink);
  // Undefined until a link starts here: until then the link result is the URL's.
  const [changed, setLinkResult] = useState<LinkResult | null | undefined>(
    undefined,
  );
  const linkResult = changed === undefined ? returned : changed;

  useEffect(stripLinkParams, []);

  // Signed in or out: every page this browser keeps renders again for who is signed in now.
  const renderAgain = async () => {
    try {
      await renderAccountAgain();
    } catch (error) {
      // Offline: at least this page renders again.
      console.error(error);
      router.refresh();
    }
  };

  const signIn = async (provider: ProviderId) => {
    // Back to the page the player signed in from (the hub, an area screen or the wordbook).
    const { error } = await authClient.signIn.social({
      provider,
      callbackURL: window.location.pathname,
    });

    return !error;
  };

  const linkProvider = async (provider: ProviderId) => {
    setLinkResult(null);
    const back = `/account?${LINK_PARAM}=${provider}`;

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
  };

  const signOut = async () => {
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
    await renderAgain();

    return true;
  };

  const deleteAccount = async () => {
    const { error } = await authClient.deleteUser();

    if (error) {
      return freshSessionFailureOf(error.code);
    }

    await renderAgain();

    return null;
  };

  return {
    user,
    linkResult,
    signIn,
    showSignedIn: renderAgain,
    linkProvider,
    signOut,
    deleteAccount,
  };
}
