import type { Breakdown } from "@fluency-arcade/core/features/progress-page/breakdown";
import {
  type ProgressWindow,
  WINDOWS,
} from "@fluency-arcade/core/features/progress-page/progressSeries";
import Link from "next/link";
import { getTranslations } from "next-intl/server";

import { progressHref } from "./progressUrl";

import p from "./progress.module.css";

/**
 * The window switch (board Pg53D): 4 WEEKS, 3 MONTHS, ALL TIME, each a link
 * to its URL so the server renders it and Back and reload keep it; it
 * keeps the breakdown table's switch.
 */
export async function WindowSwitch({
  window,
  by,
}: {
  window: ProgressWindow;
  by: Breakdown;
}) {
  const t = await getTranslations();

  return (
    <nav aria-label={t("progressPage.windowLabel")} className={p.switch}>
      {WINDOWS.map((w) => (
        <Link
          key={w}
          href={progressHref(w, by)}
          scroll={false}
          aria-current={w === window ? "page" : undefined}
          className={w === window ? p.switchOn : p.switchLink}
        >
          {t(`progressPage.windows.${w}`)}
        </Link>
      ))}
    </nav>
  );
}
