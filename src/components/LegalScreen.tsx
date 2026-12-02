"use client";

import type { ReactNode } from "react";
import { fill, strings } from "@/i18n/strings";
import { AreaScreen } from "./AreaScreen";
import n from "./nav.module.css";

/**
 * The Privacy Policy or the Terms of Service under the shared top bar (BACK
 * to the hub, the page's title strip). The prose comes from the page, a
 * server component, so it is in the static HTML.
 */
export function LegalScreen({
  screen,
  updated,
  children,
}: {
  screen: "privacy" | "terms";
  /** When the text last changed, as it reads ("2 December 2026"). */
  updated: string;
  children: ReactNode;
}) {
  return (
    <AreaScreen screen={screen}>
      {() => (
        <article className={n.legalText}>
          <p className={n.legalUpdated}>{fill(strings.legal.lastUpdated, { date: updated })}</p>
          {children}
        </article>
      )}
    </AreaScreen>
  );
}
