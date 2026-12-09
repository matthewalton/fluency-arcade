"use client";

import type { ProviderId } from "@fluency-arcade/core/features/account/providers";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { useRef, useState } from "react";

import { useArrowFocus } from "@/lib/useArrowFocus";

import { ProviderMark } from "../../components/icons/ProviderMark";
import { useScreenAccount } from "../../components/ScreenAccount";
import { Button } from "../../components/ui/Button";
import { Dialog } from "../../components/ui/Dialog";

import a from "./account.module.css";

/**
 * Sign-in panel: one button per shown OAuth provider, the consent line, and a way
 * back to guest play. Focus starts on the first provider; ↑ ↓ move along them.
 */
export function SignInDialog({
  onClose,
  onSignIn,
}: {
  onClose: () => void;
  onSignIn: (provider: ProviderId) => Promise<boolean>;
}) {
  const t = useTranslations();
  const { shownProviders: shown } = useScreenAccount();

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
      title={t("account.panelTitle")}
      closeLabel={t("title.close")}
      onClose={onClose}
      className={a.dialog}
      initialFocus={first}
    >
      <p className={a.body}>{t("account.panelBody")}</p>
      <div ref={providers} className={a.providers}>
        {shown.map((p, i) => (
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
              {t("account.continueWith", {
                provider: t(`account.providers.${p}`),
              }).toUpperCase()}
            </span>
          </Button>
        ))}
      </div>
      {failed && (
        <p className={a.error} role="alert">
          {t("account.signInFailed")}
        </p>
      )}
      <p className={a.consent}>
        {t.rich("legal.consent", {
          terms: (chunks) => <Link href="/terms">{chunks}</Link>,
          privacy: (chunks) => <Link href="/privacy">{chunks}</Link>,
        })}
      </p>
      <Button className={a.guest} onClick={onClose}>
        {t("account.keepGuest")}
      </Button>
    </Dialog>
  );
}
