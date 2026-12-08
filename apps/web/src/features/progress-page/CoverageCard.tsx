import { DIFFICULTIES, MAX_TIER } from "@fluency-arcade/core/config/game";
import type { TierCoverage } from "@fluency-arcade/core/features/progress-page/packCoverage";
import { tierName } from "@fluency-arcade/core/features/wordbook/filterNames";
import { getTranslations } from "next-intl/server";

import p from "./progress.module.css";

const share = (n: number, size: number) =>
  size > 0 ? Math.round((100 * n) / size) : 0;

type Row = TierCoverage & { name: string };

/** One difficulty: its name and figures over its bar, SOLID then seen. */
async function TierRow({ row: r, loading }: { row: Row; loading: boolean }) {
  const t = await getTranslations();
  const solid = share(r.solid, r.size);

  return (
    <li className={p.tier}>
      <div className={p.tierHead}>
        <span className={p.tierName}>{r.name}</span>
        {loading ? (
          <span className={`${p.block} ${p.tierStatBlock}`} />
        ) : (
          <span className={p.tierStat}>
            {t("progressPage.coverage.stat", {
              seen: share(r.seen, r.size),
              solid,
              size: r.size,
            })}
          </span>
        )}
      </div>
      {loading ? (
        <span className={`${p.block} ${p.tierBarBlock}`} />
      ) : (
        <div
          role="img"
          aria-label={t("progressPage.coverage.aria", {
            tier: r.name,
            seen: r.seen,
            size: r.size,
            solid: r.solid,
          })}
          className={p.tierBar}
        >
          <span
            className={p.tierSolid}
            style={{ width: `${String(solid)}%` }}
          />
          <span
            className={p.tierSeen}
            style={{ width: `${String(share(r.seen, r.size) - solid)}%` }}
          />
        </div>
      )}
    </li>
  );
}

/**
 * PACK COVERAGE (board Pg53DCover): per difficulty, the share of the pack's
 * items answered at least once and the share SOLID now, as one bar each
 * with a key. It is always now, whatever the window. The names, key and
 * caption render at once; the figures and bars are flat blocks while
 * loading, one row per difficulty.
 */
export async function CoverageCard({
  coverage,
  language,
}: {
  /** Null while loading. */
  coverage: TierCoverage[] | null;
  /** The pack's target language, as the interface names it. */
  language: string;
}) {
  const t = await getTranslations();
  const rows: Row[] =
    coverage?.map((c) => ({ ...c, name: tierName(c.tier, t) })) ??
    DIFFICULTIES.map((d) => ({
      tier: MAX_TIER[d],
      name: t(`difficulty.names.${d}`),
      size: 0,
      seen: 0,
      solid: 0,
    }));

  return (
    <section aria-labelledby="coverage-title" className={p.card}>
      <h2 id="coverage-title" className={p.name}>
        {t("progressPage.coverage.name")}
      </h2>
      <div className={p.key}>
        <span>
          <span className={p.swatchSolid} aria-hidden="true" />
          {t("progressPage.coverage.solidKey")}
        </span>
        <span>
          <span className={p.swatchSeen} aria-hidden="true" />
          {t("progressPage.coverage.seenKey")}
        </span>
        <span>
          <span className={p.swatchUnseen} aria-hidden="true" />
          {t("progressPage.coverage.unseenKey")}
        </span>
      </div>
      <ul className={p.tiers}>
        {rows.map((r) => (
          <TierRow key={r.tier} row={r} loading={!coverage} />
        ))}
      </ul>
      <p className={p.caption}>
        <span>{t("progressPage.coverage.caption", { language })}</span>
        <span className={p.meaning}>{t("progressPage.coverage.meaning")}</span>
      </p>
    </section>
  );
}
