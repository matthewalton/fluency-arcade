import {
  type Breakdown,
  type BreakdownRow,
  BREAKDOWNS,
  type RowKey,
  rowKeys,
} from "@fluency-arcade/core/features/progress-page/breakdown";
import type { ProgressWindow } from "@fluency-arcade/core/features/progress-page/progressSeries";
import { focusKindName } from "@fluency-arcade/core/features/wordbook/focusKindName";
import type { PackShell } from "@fluency-arcade/core/packs/types";
import Link from "next/link";
import { getTranslations } from "next-intl/server";

import { BreakdownList } from "./BreakdownList";
import { progressHref } from "./progressUrl";
import { RowCharts } from "./RowCharts";
import { RowHead } from "./RowHead";

import b from "./breakdown.module.css";
import p from "./progress.module.css";

/** A row's name, and how its charts' captions name it ("in Word Strike"). */
async function rowName(k: RowKey, pack: PackShell) {
  const t = await getTranslations();

  switch (k.by) {
    case "game":
      return {
        name: t(`modes.${k.key}`).toUpperCase(),
        where: t("progressPage.breakdown.inGame", {
          name: t(`modes.${k.key}`),
        }),
      };

    case "difficulty": {
      const name = t(`difficulty.names.${k.key}`);

      return {
        name,
        where: t("progressPage.breakdown.inDifficulty", {
          name: name.toLowerCase(),
        }),
      };
    }

    case "prompt": {
      const name = focusKindName(k.key, pack, t);

      return {
        name: name.toUpperCase(),
        where:
          k.key === "gap" || k.key === "matching"
            ? t("progressPage.breakdown.inGame", { name: name.toLowerCase() })
            : t("progressPage.breakdown.inPrompt", { name }),
      };
    }
  }
}

/** The GAME / DIFFICULTY / PROMPT switch, each a link to its URL so Back and reload keep it. */
async function BreakdownSwitch({
  window,
  by,
}: {
  window: ProgressWindow;
  by: Breakdown;
}) {
  const t = await getTranslations();

  return (
    <nav
      aria-label={t("progressPage.breakdown.switchLabel")}
      className={`${p.switch} ${b.switch}`}
    >
      {BREAKDOWNS.map((k) => (
        <Link
          key={k}
          href={progressHref(window, k)}
          scroll={false}
          aria-current={k === by ? "page" : undefined}
          className={k === by ? p.switchOn : p.switchLink}
        >
          {t(`progressPage.breakdown.by.${k}`)}
        </Link>
      ))}
    </nav>
  );
}

/**
 * BREAKDOWN, under the charts (round 53, option D, board Pg53DTable): the
 * switch, a caption, the column heads on a tablet and desktop, then every
 * row of the breakdown the URL names, each opening to its own three
 * charts, and a line on what counts. While `rows` loads (null) every name,
 * head and caption is in place and the figures are flat blocks.
 */
export async function BreakdownTable({
  window,
  by,
  pack,
  rows,
}: {
  window: ProgressWindow;
  by: Breakdown;
  pack: PackShell;
  /** Null while loading. */
  rows: BreakdownRow[] | null;
}) {
  const t = await getTranslations();
  const windowName = t(`progressPage.windows.${window}`);
  const entries: { k: RowKey; row: BreakdownRow | null }[] = rows
    ? rows.map((row) => ({ k: row, row }))
    : rowKeys(by).map((k) => ({ k, row: null }));
  const listRows = await Promise.all(
    entries.map(async ({ k, row }) => {
      const { name, where } = await rowName(k, pack);

      return {
        id: k.key,
        head: <RowHead name={name} row={row} />,
        charts: row?.series ? (
          <RowCharts window={window} series={row.series} where={where} />
        ) : null,
      };
    }),
  );

  return (
    <section aria-labelledby="breakdown-name" className={b.table}>
      <div className={b.top}>
        <h2 id="breakdown-name" className={p.name}>
          {t("progressPage.breakdown.name")}
        </h2>
        <BreakdownSwitch window={window} by={by} />
      </div>
      <p className={b.caption}>
        {t("progressPage.breakdown.caption", {
          window: t(`progressPage.breakdown.windowText.${window}`),
          per: t(`progressPage.per.${window}`),
        })}
      </p>
      <div className={b.heads} aria-hidden="true">
        <span>{t(`progressPage.breakdown.by.${by}`)}</span>
        <span className={b.solidHead}>
          <span className={p.solidMark}>
            <span />
            <span />
            <span />
          </span>
          {t("progressPage.breakdown.solidHead")}
        </span>
        <span>
          {t("progressPage.breakdown.rightHead", { window: windowName })}
        </span>
        <span>
          {t("progressPage.breakdown.speedHead", { window: windowName })}
        </span>
        <span>{t(`progressPage.breakdown.sparkHead.${window}`)}</span>
      </div>
      <BreakdownList rows={listRows} />
      <p className={b.foot}>
        {t(`progressPage.breakdown.foot.${by}`, {
          listening: focusKindName("toBase", pack, t),
        })}
      </p>
    </section>
  );
}
