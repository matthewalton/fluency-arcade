import { strings } from "@/i18n/strings";
import { ORDERS, type WordbookOrder } from "@/lib/wordbookFilter";

import w from "../wordbook.module.css";

const s = strings.wordbook;
const ORDER_NAMES: Record<WordbookOrder, string> = {
  newest: s.newest,
  oldest: s.oldest,
  most: s.mostMissed,
  slowest: s.slowest,
  tooSlow: s.tooSlowOrder,
};

/** The ORDER the select's value names (it only ever holds one of the options). */
const pickOrder = (v: string): WordbookOrder =>
  ORDERS.find((o) => o === v) ?? "newest";

/** MISSED's ORDER select; hovering or focusing it prefetches each order's first page. */
export function OrderSelect({
  value,
  onPrefetch,
  onChange,
}: {
  value: WordbookOrder;
  onPrefetch: () => void;
  onChange: (order: WordbookOrder) => void;
}) {
  return (
    <label className={w.order}>
      <span className={w.orderLabel}>{s.order}</span>
      <select
        className={w.orderSelect}
        value={value}
        onPointerEnter={onPrefetch}
        onFocus={onPrefetch}
        onChange={(e) => onChange(pickOrder(e.target.value))}
      >
        {ORDERS.map((o) => (
          <option key={o} value={o}>
            {ORDER_NAMES[o]}
          </option>
        ))}
      </select>
    </label>
  );
}
