import type { ProviderId } from "@fluency-arcade/core/features/account/providers";
import { useState } from "react";

import type { FreshSessionFailure } from "./deleteAccount";
import { unlinkProvider } from "./server/unlink";

/** Why the last unlink didn't happen, and of which provider. */
export type UnlinkFailed = {
  provider: ProviderId;
  failure: FreshSessionFailure;
};

/**
 * LINK and UNLINK on the account page's sign-in methods, one provider at a
 * time: `busy` is the provider being linked or unlinked, and `unlinkFailed`
 * why the last unlink didn't happen (a failed link comes back in the URL).
 */
export function useMethodActions(
  onLink: (provider: ProviderId) => Promise<boolean>,
) {
  // The provider being linked or unlinked; one at a time.
  const [busy, setBusy] = useState<ProviderId | null>(null);
  const [unlinkFailed, setUnlinkFailed] = useState<UnlinkFailed | null>(null);

  const link = async (provider: ProviderId) => {
    setBusy(provider);
    setUnlinkFailed(null);

    try {
      // On success the page redirects to the provider; stay busy until then.
      if (await onLink(provider)) {
        return;
      }
    } catch (error) {
      // onLink shows its own failure line; anything else lands here.
      console.error(error);
    }

    setBusy(null);
  };

  const unlink = async (provider: ProviderId) => {
    setBusy(provider);
    setUnlinkFailed(null);
    let failure: FreshSessionFailure | null;

    try {
      // Unlinked, the page's account is read again without it.
      failure = await unlinkProvider(provider);
    } catch (error) {
      // Offline: the same line as a refused unlink.
      console.error(error);
      failure = "failed";
    }

    setUnlinkFailed(failure && { provider, failure });
    setBusy(null);
  };

  return { busy, unlinkFailed, link, unlink };
}
