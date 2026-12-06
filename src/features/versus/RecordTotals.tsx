import { useTranslations } from "next-intl";

import type { VersusRecord } from "@/features/versus/versusRecord";

import r from "./versusRecord.module.css";

/**
 * A versus record's totals: PLAYED, WON, LOST, DRAWN once there is a draw,
 * and WIN RATE once it has one. The record against people and VS BOTS both
 * show them.
 */
export function RecordTotals({
  record,
}: {
  record: Pick<VersusRecord, "played" | "won" | "lost" | "drawn" | "winRate">;
}) {
  const t = useTranslations();

  const totals = [
    { label: t("versusRecord.played"), value: String(record.played) },
    { label: t("versusRecord.won"), value: String(record.won) },
    { label: t("versusRecord.lost"), value: String(record.lost) },
    ...(record.drawn > 0
      ? [{ label: t("versusRecord.drawn"), value: String(record.drawn) }]
      : []),
    ...(record.winRate == null
      ? []
      : [
          {
            label: t("versusRecord.winRate"),
            value: t("versusRecord.percent", { n: record.winRate }),
          },
        ]),
  ];

  return (
    <dl className={r.totals}>
      {totals.map((total) => (
        <div key={total.label} className={r.total}>
          <dt className={r.totalLabel}>{total.label}</dt>
          <dd className={r.totalValue}>{total.value}</dd>
        </div>
      ))}
    </dl>
  );
}
