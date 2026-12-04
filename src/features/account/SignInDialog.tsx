"use client";

import Link from "next/link";
import { useRef, useState } from "react";

import { type ProviderId, PROVIDERS } from "@/features/account/providers";
import { fill } from "@/i18n/fill";
import { useStrings } from "@/i18n/StringsProvider";
import { useArrowFocus } from "@/lib/useArrowFocus";

import { ProviderMark } from "../../components/icons/ProviderMark";
import { Template } from "../../components/LangSpan";
import { Button } from "../../components/ui/Button";
import { Dialog } from "../../components/ui/Dialog";

import a from "./account.module.css";

/**
 * Sign-in panel: one button per OAuth provider, the consent line, and a way
 * back to guest play. Focus starts on the first provider; ↑ ↓ move along them.
 */
export function SignInDialog({
  onClose,
  onSignIn,
}: {
  onClose: () => void;
  onSignIn: (provider: ProviderId) => Promise<boolean>;
}) {
  const strings = useStrings();

  const [busy, setBusy] = useState<ProviderId | null>(null);
  const [failed, setFailed] = useState(false);
  const providers = useRef<HTMLDivElement>(null);
  const first = useRef<HTMLButtonElement>(null);

  useArrowFocus(providers);

  const choose = async (provider: ProviderId) => {
    setBusy(provider);
    setFailed(false);
    // On success the browser leaves for the provider, so only failure returns here.
    let ok: boolean;

    try {
      ok = await onSignIn(provider);
    } catch {
      ok = false;
    }

    if (!ok) {
      setBusy(null);
      setFailed(true);
    }
  };

  return (
    <Dialog
      title={strings.account.panelTitle}
      closeLabel={strings.title.close}
      onClose={onClose}
      className={a.dialog}
      initialFocus={first}
    >
      <p className={a.body}>{strings.account.panelBody}</p>
      <div ref={providers} className={a.providers}>
        {PROVIDERS.map((p, i) => (
          <Button
            key={p}
            ref={i === 0 ? first : undefined}
            className={a.provider}
            disabled={busy != null}
            aria-busy={busy === p || undefined}
            onClick={() => void choose(p)}
          >
            <ProviderMark provider={p} className={a.mark} />
            <span>
              {fill(strings.account.continueWith, {
                provider: strings.account.providers[p],
              }).toUpperCase()}
            </span>
          </Button>
        ))}
      </div>
      {failed && (
        <p className={a.error} role="alert">
          {strings.account.signInFailed}
        </p>
      )}
      <p className={a.consent}>
        <Template
          text={strings.legal.consent}
          values={{
            terms: <Link href="/terms">{strings.legal.termsLink}</Link>,
            privacy: (
              <Link href="/privacy">{strings.legal.consentPrivacy}</Link>
            ),
          }}
        />
      </p>
      <Button className={a.guest} onClick={onClose}>
        {strings.account.keepGuest}
      </Button>
    </Dialog>
  );
}
