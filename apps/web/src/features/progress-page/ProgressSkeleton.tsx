import type { ProgressWindow } from "@fluency-arcade/core/features/progress-page/progressSeries";
import { getTranslations } from "next-intl/server";

import { ProgressView } from "./ProgressView";

import styles from "../duel/game.module.css";
import p from "./progress.module.css";

/**
 * The Progress page while it loads (round 53, loading board): the page
 * itself with no figures, so every name, key and caption is in place and
 * the numbers and plots are flat blocks. `shell` is the static page's,
 * before the pack and the window are read: it stands in its own `<main>`.
 */
export async function ProgressSkeleton({
  language = null,
  window = "4w",
  shell = false,
}: {
  language?: string | null;
  window?: ProgressWindow;
  shell?: boolean;
}) {
  const t = await getTranslations();

  const skeleton = (
    <>
      <p className={styles.srOnly} role="status">
        {t("progressPage.loading")}
      </p>
      <div className={p.skeleton} inert>
        <ProgressView language={language} window={window} progress={null} />
      </div>
    </>
  );

  return shell ? <main className={p.body}>{skeleton}</main> : skeleton;
}
