import type { Breakdown } from "@fluency-arcade/core/features/progress-page/breakdown";
import type { ProgressWindow } from "@fluency-arcade/core/features/progress-page/progressSeries";
import { getPackShell } from "@fluency-arcade/core/packs/index";
import type { PackShell } from "@fluency-arcade/core/packs/types";
import { getTranslations } from "next-intl/server";

import { shownPackId } from "../language/packCookie";
import { BreakdownTable } from "./BreakdownTable";
import { ProgressView } from "./ProgressView";

import styles from "../duel/game.module.css";
import p from "./progress.module.css";

/**
 * The breakdown table while it loads: every name, head and caption in
 * place, the figures flat blocks. Under the page's shell skeleton, which
 * has the one status line, `status` is false.
 */
export async function BreakdownSkeleton({
  window,
  by,
  pack,
  status = true,
}: {
  window: ProgressWindow;
  by: Breakdown;
  pack: PackShell;
  status?: boolean;
}) {
  const t = await getTranslations();

  return (
    <>
      {status && (
        <p className={styles.srOnly} role="status">
          {t("progressPage.loading")}
        </p>
      )}
      <div className={p.skeleton} inert>
        <BreakdownTable window={window} by={by} pack={pack} rows={null} />
      </div>
    </>
  );
}

/**
 * The Progress page's charts while they load (round 53, loading board):
 * the page itself with no figures, so every name, key and caption is in
 * place and the numbers and plots are flat blocks. `shell` is the static
 * page's, before the pack and the URL are read: it stands in its own
 * `<main>`, over the breakdown table's skeleton (GAME, as a first visit).
 */
export async function ProgressSkeleton({
  language = null,
  window = "4w",
  by = "game",
  shell = false,
}: {
  language?: string | null;
  window?: ProgressWindow;
  by?: Breakdown;
  shell?: boolean;
}) {
  const t = await getTranslations();

  const skeleton = (
    <>
      <p className={styles.srOnly} role="status">
        {t("progressPage.loading")}
      </p>
      <div className={p.skeleton} inert>
        <ProgressView
          language={language}
          window={window}
          by={by}
          progress={null}
        />
      </div>
    </>
  );

  return shell ? (
    <main className={p.body}>
      {skeleton}
      <BreakdownSkeleton
        window={window}
        by={by}
        pack={getPackShell(shownPackId(null))}
        status={false}
      />
    </main>
  ) : (
    skeleton
  );
}
