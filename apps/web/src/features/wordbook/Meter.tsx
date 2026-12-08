import { percent } from "@fluency-arcade/core/features/wordbook/rowText";
import { useTranslations } from "next-intl";

import w from "./wordbook.module.css";

const METER_SQUARES = 5;

/** Right answers out of all as five squares, named by the share right. */
export function Meter({ right, total }: { right: number; total: number }) {
  const t = useTranslations();
  const filled = Math.round((METER_SQUARES * right) / Math.max(total, 1));

  return (
    <span
      className={w.meter}
      role="img"
      aria-label={t("wordbook.meterAria", { n: percent(right, total) })}
    >
      {Array.from({ length: METER_SQUARES }, (_, i) => (
        <span key={i} className={i < filled ? w.meterOn : w.meterOff} />
      ))}
    </span>
  );
}
