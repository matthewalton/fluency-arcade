import type { Label } from "@fluency-arcade/core/features/wordbook/itemLabel";
import { useTranslations } from "next-intl";
import type { ReactNode } from "react";

import { chevron } from "./WordbookIcons";

import game from "../duel/game.module.css";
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
 * A group's count as its header shows it, `12`, or `3/12` while filtered
 * (`matched` set), and as screen readers hear it: "12 items", "3 of 12 items".
 */
export function GroupCount({
  matched,
  total,
}: {
  matched: number | null;
  total: number;
}) {
  const t = useTranslations("wordbook");

  return (
    <>
      <span aria-hidden="true">
        {matched === null ? total : t("filteredCount", { n: matched, total })}
      </span>
      <span className={game.srOnly}>
        {matched === null
          ? t("groupCountAria", { n: total })
          : t("groupFilteredAria", { n: matched, total })}
      </span>
    </>
  );
}

/**
 * What a label's group header shows, inside the Book's folding button or the
 * skeleton's block, both in the group's `<h3>`: the meter, the name (`nameId`
 * names the group), the count, the label's line (wide screens only) and the
 * caret. With `countAria`, screen readers hear the count in words instead of
 * the bare number or "3/12".
 */
export function GroupHead({
  label,
  name,
  nameId,
  line,
  count,
  countAria,
}: {
  label: Label;
  name: string;
  nameId?: string;
  line: string;
  count: ReactNode;
  countAria?: string;
}) {
  return (
    <>
      <LabelMeter label={label} />
      <span id={nameId} className={w.groupName}>
        {name}
      </span>
      <span className={w.groupCount} aria-hidden={countAria ? true : undefined}>
        {count}
      </span>
      {countAria && <span className={game.srOnly}>{countAria}</span>}
      <span className={w.groupLine}>{line}</span>
      {chevron}
    </>
  );
}
