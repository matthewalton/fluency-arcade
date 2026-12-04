"use client";

import { useTranslations } from "next-intl";
import type { ReactNode } from "react";

import { AreaScreen } from "../hub/AreaScreen";

import n from "../../components/nav.module.css";

/**
 * The Privacy Policy, the Terms of Service or the Credits under the shared top bar (BACK
 * to the hub, the page's title strip). The prose comes from the page, a
 * server component, so it is in the page's HTML, in the chosen pack's hole.
 */
export function LegalScreen({
  screen,
  updated,
  children,
}: (
  | {
      screen: "privacy" | "terms";
      /** When the text last changed, as it reads ("2 December 2026"). */
      updated: string;
    }
  | {
      screen: "credits";
      /** None: the Credits are generated. */ updated?: never;
    }
) & { children: ReactNode }) {
  const t = useTranslations();

  return (
    <AreaScreen screen={screen}>
      {() => (
        <article className={n.legalText}>
          {updated && (
            <p className={n.legalUpdated}>
              {t("legal.lastUpdated", { date: updated })}
            </p>
          )}
          {children}
        </article>
      )}
    </AreaScreen>
  );
}
