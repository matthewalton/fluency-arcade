import type { Label } from "@fluency-arcade/core/features/wordbook/itemLabel";
import type { ReactNode } from "react";

import { chevron } from "./WordbookIcons";

import w from "./wordbook.module.css";

/** Each label's header colour. */
export const LABEL_CLASS: Record<Label, string> = {
  due: w.labelDue,
  learning: w.labelLearning,
  new: w.labelNew,
  solid: w.labelSolid,
};

const SQUARE = { on: w.squareOn, warn: w.squareWarn, off: w.squareOff };

/** Each label's three-square meter (board Wb52List): DUE's last square red, NEW's all empty, SOLID's all full. */
const METER: Record<Label, readonly (keyof typeof SQUARE)[]> = {
  due: ["on", "on", "warn"],
  learning: ["on", "on", "off"],
  new: ["off", "off", "off"],
  solid: ["on", "on", "on"],
};

/**
 * What a label's group header shows, inside the Book's `<summary>` or the
 * skeleton's block: the meter, the name, the count, the label's line (wide
 * screens only) and the caret.
 */
export function GroupHead({
  label,
  name,
  line,
  count,
}: {
  label: Label;
  name: string;
  line: string;
  count: ReactNode;
}) {
  return (
    <>
      <span className={w.labelMeter} aria-hidden="true">
        {METER[label].map((square, i) => (
          <span key={i} className={SQUARE[square]} />
        ))}
      </span>
      <h3 className={w.groupName}>{name}</h3>
      <span className={w.groupCount}>{count}</span>
      <span className={w.groupLine}>{line}</span>
      {chevron}
    </>
  );
}
