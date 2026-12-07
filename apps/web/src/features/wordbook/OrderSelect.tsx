import { orderName } from "@fluency-arcade/core/features/wordbook/filterNames";
import {
  ORDERS,
  type WordbookOrder,
} from "@fluency-arcade/core/features/wordbook/wordbookFilter";
import { useTranslations } from "next-intl";

import w from "./wordbook.module.css";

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
              {orderName(o, t)}
            </option>
          ))}
        </select>
      </span>
    </label>
  );
}
