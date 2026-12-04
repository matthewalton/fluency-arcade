import { useId, useState } from "react";

import { type ProviderId, PROVIDERS } from "@/features/account/providers";
import { fill } from "@/i18n/fill";
import { useStrings } from "@/i18n/StringsProvider";

import { ProviderMark } from "../../components/icons/ProviderMark";
import { Button } from "../../components/ui/Button";
import { MenuGroup, MenuItem, MenuLabel } from "../../components/ui/Menu";

import a from "./account.module.css";

/**
 * The account menu's sign-in methods: each provider, marked LINKED or with a
 * LINK item that sends the browser to the provider.
 */
export function SignInMethods({
  linked,
  onLink,
}: {
  /** The account's linked sign-in methods, from the session. */
  linked: ProviderId[];
  onLink: (provider: ProviderId) => Promise<boolean>;
}) {
  const strings = useStrings();

  const [linking, setLinking] = useState<ProviderId | null>(null);
  const methodsId = useId();

  const link = async (provider: ProviderId) => {
    setLinking(provider);

    try {
      // On success the page redirects to the provider; stay busy until then.
      if (await onLink(provider)) {
        return;
      }
    } catch (error) {
      // onLink shows its own failure line; anything else lands here.
      console.error(error);
    }

    setLinking(null);
  };

  return (
    <MenuGroup className={a.methods} aria-labelledby={methodsId}>
      <MenuLabel id={methodsId} className={a.methodsLabel}>
        {strings.account.signInMethods}
      </MenuLabel>
      <div className={a.methodList}>
        {PROVIDERS.map((p) => {
          const providerName = strings.account.providers[p];
          const row = (
            <>
              <ProviderMark provider={p} className={a.mark} />
              <span className={a.methodName}>{providerName.toUpperCase()}</span>
            </>
          );

          // A linked method is a disabled item, so a screen reader still reads it
          // while the arrow keys pass over it; an unlinked one's LINK is the item.
          return linked.includes(p) ? (
            <MenuItem
              key={p}
              disabled
              className={a.method}
              aria-label={fill(strings.account.linkedAria, {
                provider: providerName,
              })}
            >
              {row}
              <LinkedMark />
            </MenuItem>
          ) : (
            <div key={p} className={a.method}>
              {row}
              <MenuItem
                asChild
                disabled={linking != null}
                // Stay open while the browser leaves for the provider.
                onSelect={(e) => {
                  e.preventDefault();
                  void link(p);
                }}
              >
                <Button
                  className={a.linkButton}
                  aria-label={fill(strings.account.linkAria, {
                    provider: providerName,
                  })}
                  aria-busy={linking === p}
                >
                  {strings.account.link}
                </Button>
              </MenuItem>
            </div>
          );
        })}
      </div>
    </MenuGroup>
  );
}

/** A tick and LINKED, at the end of a linked method's row. */
function LinkedMark() {
  const strings = useStrings();

  return (
    <span className={a.linked}>
      <svg viewBox="0 0 6 5" shapeRendering="crispEdges" aria-hidden="true">
        <path
          fill="currentColor"
          d="M5 0h1v1h-1zM4 1h1v1h-1zM0 2h1v1h-1zM3 2h1v1h-1zM1 3h2v1h-2zM2 4h1v1h-1z"
        />
      </svg>
      {strings.account.linked}
    </span>
  );
}
