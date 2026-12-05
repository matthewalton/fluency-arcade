import type { ReactNode } from "react";

import { getShellTranslations } from "@/i18n/shellTranslations";

import { AreaBar } from "../hub/AreaBar";

import n from "../../components/nav.module.css";
import styles from "../duel/game.module.css";

/**
 * The Privacy Policy, the Terms of Service or the Credits under the shared
 * top bar (BACK to the hub, the page's title strip). Outside a pack: in the
 * default interface language, and reading neither the chosen pack nor the
 * account, so the whole page is static. The top bar's corner is held empty.
 */
export async function LegalScreen({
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
  const t = await getShellTranslations();

  return (
    <div className={`${styles.page} ${n.menuScale}`}>
      <div className={n.screen}>
        <AreaBar screen={screen} shell />
        <article className={n.legalText}>
          {updated && (
            <p className={n.legalUpdated}>
              {t("legal.lastUpdated", { date: updated })}
            </p>
          )}
          {children}
        </article>
      </div>
    </div>
  );
}
