import { useTranslations } from "next-intl";

import { ORDERS, type WordbookOrder } from "@/features/wordbook/wordbookFilter";
import type { Translator } from "@/i18n/translator";

import w from "./wordbook.module.css";

const orderNames = (t: Translator): Record<WordbookOrder, string> => ({
  newest: t("wordbook.newest"),
  oldest: t("wordbook.oldest"),
  most: t("wordbook.mostMissed"),
  slowest: t("wordbook.slowest"),
  tooSlow: t("wordbook.tooSlowOrder"),
});

/** The ORDER the select's value names (it only ever holds one of the options). */
const pickOrder = (v: string): WordbookOrder =>
  ORDERS.find((o) => o === v) ?? "newest";

/** MISSED's ORDER select; a pick navigates to that order's first page. */
export function OrderSelect({
  value,
  onChange,
}: {
  value: WordbookOrder;
  onChange: (order: WordbookOrder) => void;
}) {
  const t = useTranslations();

  return (
    <label className={w.order}>
      <span className={w.orderLabel}>{t("wordbook.order")}</span>
      <span data-focus-field>
        <select
          className={w.orderSelect}
          value={value}
          onChange={(e) => onChange(pickOrder(e.target.value))}
        >
          {ORDERS.map((o) => (
            <option key={o} value={o}>
              {orderNames(t)[o]}
            </option>
          ))}
        </select>
      </span>
    </label>
  );
}
