import { ORDERS, type WordbookOrder } from "@/features/wordbook/wordbookFilter";
import type { Strings } from "@/i18n/en";
import { useStrings } from "@/i18n/StringsProvider";

import w from "./wordbook.module.css";

const orderNames = (s: Strings["wordbook"]): Record<WordbookOrder, string> => ({
  newest: s.newest,
  oldest: s.oldest,
  most: s.mostMissed,
  slowest: s.slowest,
  tooSlow: s.tooSlowOrder,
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
  const strings = useStrings();
  const s = strings.wordbook;

  return (
    <label className={w.order}>
      <span className={w.orderLabel}>{s.order}</span>
      <span data-focus-field>
        <select
          className={w.orderSelect}
          value={value}
          onChange={(e) => onChange(pickOrder(e.target.value))}
        >
          {ORDERS.map((o) => (
            <option key={o} value={o}>
              {orderNames(s)[o]}
            </option>
          ))}
        </select>
      </span>
    </label>
  );
}
