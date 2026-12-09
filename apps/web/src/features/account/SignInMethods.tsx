"use client";

import {
  canUnlink,
  type ProviderId,
} from "@fluency-arcade/core/features/account/providers";
import { useTranslations } from "next-intl";
import { useId } from "react";

import type { LinkResult } from "@/features/account/useAccount";
import type { Translator } from "@/i18n/translator";

import { ProviderMark } from "../../components/icons/ProviderMark";
import { useScreenAccount } from "../../components/ScreenAccount";
import { Button } from "../../components/ui/Button";
import { LinkedTick } from "./LinkedTick";
import { type UnlinkFailed, useMethodActions } from "./useMethodActions";

import a from "./account.module.css";
import p from "./accountPage.module.css";

/** The line under the methods when the last unlink, or the link just returned from, didn't work. */
function failureLine(
  t: Translator,
  unlinkFailed: UnlinkFailed | null,
  linkResult: LinkResult | null,
): string | null {
  if (unlinkFailed) {
    return t(
      unlinkFailed.failure === "signInAgain"
        ? "account.unlinkSignInAgain"
        : "account.unlinkFailed",
      { provider: t(`account.providers.${unlinkFailed.provider}`) },
    );
  }

  if (!linkResult?.error) {
    return null;
  }

  return t(
    linkResult.error === "taken" ? "account.linkTaken" : "account.linkFailed",
    { provider: t(`account.providers.${linkResult.provider}`) },
  );
}

/**
 * The account page's SIGN-IN METHODS: each provider, LINKED with UNLINK
 * (left out on the last one, so the account keeps a way in), or with LINK,
 * which sends the browser to the provider. A link or unlink that didn't work
 * says so on one line.
 */
export function SignInMethods({
  linked,
  linkResult,
  onLink,
}: {
  /** The account's linked sign-in methods, from the session. */
  linked: ProviderId[];
  linkResult: LinkResult | null;
  onLink: (provider: ProviderId) => Promise<boolean>;
}) {
  const t = useTranslations();
  const { shownProviders } = useScreenAccount();

  const { busy, unlinkFailed, link, unlink } = useMethodActions(onLink);
  const headingId = useId();

  const failure = failureLine(t, unlinkFailed, linkResult);

  return (
    <section className={p.section} aria-labelledby={headingId}>
      <h2 id={headingId} className={p.label}>
        {t("account.signInMethods")}
      </h2>
      <ul className={p.methods}>
        {shownProviders.map((provider) => {
          const providerName = t(`account.providers.${provider}`);
          const isLinked = linked.includes(provider);

          return (
            <li key={provider} className={p.method}>
              <ProviderMark provider={provider} className={p.mark} />
              <span className={p.methodName}>{providerName.toUpperCase()}</span>
              {isLinked && (
                <span className={a.linked}>
                  <LinkedTick />
                  {t("account.linked")}
                </span>
              )}
              {canUnlink(linked, provider) && (
                <Button
                  className={p.unlink}
                  disabled={busy != null}
                  aria-busy={busy === provider || undefined}
                  aria-label={t("account.unlinkAria", {
                    provider: providerName,
                  })}
                  onClick={() => void unlink(provider)}
                >
                  {t("account.unlink")}
                </Button>
              )}
              {!isLinked && (
                <Button
                  className={a.linkButton}
                  disabled={busy != null}
                  aria-busy={busy === provider || undefined}
                  aria-label={t("account.linkAria", {
                    provider: providerName,
                  })}
                  onClick={() => void link(provider)}
                >
                  {t("account.link")}
                </Button>
              )}
            </li>
          );
        })}
      </ul>
      {failure && (
        <p className={a.linkError} role="alert">
          {failure}
        </p>
      )}
    </section>
  );
}
