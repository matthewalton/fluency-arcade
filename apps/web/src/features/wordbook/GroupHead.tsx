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

/** A label's three squares, as its group header, its PROGRESS count and its focus items show them. */
export function LabelMeter({ label }: { label: Label }) {
  return (
    <span className={w.labelMeter} aria-hidden="true">
      {METER[label].map((square, i) => (
        <span key={i} className={SQUARE[square]} />
      ))}
    </span>
  );
}

/**
 * What a label's group header shows, inside the Book's folding button or the
 * skeleton's block, both in the group's `<h3>`: the meter, the name (`nameId`
 * names the group), the count, the label's line (wide screens only) and the
 * caret.
 */
export function GroupHead({
  label,
  name,
  nameId,
  line,
  count,
}: {
  label: Label;
  name: string;
  nameId?: string;
  line: string;
  count: ReactNode;
}) {
  return (
    <>
      <LabelMeter label={label} />
      <span id={nameId} className={w.groupName}>
        {name}
      </span>
      <span className={w.groupCount}>{count}</span>
      <span className={w.groupLine}>{line}</span>
      {chevron}
    </>
  );
}
