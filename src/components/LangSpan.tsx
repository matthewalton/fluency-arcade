import type { CSSProperties, ReactNode } from "react";

import type { LangText } from "@/game/types";

import styles from "./reading.module.css";

/**
 * A word's text, with its reading in small text under it when it has one
 * (furigana-style ruby). Goes inside an element that sets `lang`.
 */
export function WordWithReading({
  text,
  reading,
}: {
  text: string;
  reading?: string;
}) {
  if (!reading) {
    return text;
  }

  return (
    <ruby className={styles.ruby}>
      {text}
      <rp>(</rp>
      <rt className={styles.reading}>{reading}</rt>
      <rp>)</rp>
    </ruby>
  );
}

/** Inline text tagged with its language and direction, and its reading under it if it has one. */
export function LangSpan({
  t,
  className,
}: {
  t: LangText;
  className?: string;
}) {
  return (
    <span lang={t.lang} dir={t.dir} className={className}>
      <WordWithReading text={t.text} reading={t.reading} />
    </span>
  );
}

export function wordBreakStyle(t: Pick<LangText, "wordBreak">): CSSProperties {
  return { wordBreak: t.wordBreak ?? "normal" };
}

/** Render a strings template, substituting {name} with React nodes. */
export function Template({
  text,
  values,
}: {
  text: string;
  values: Record<string, ReactNode>;
}) {
  const parts = text.split(/(\{\w+\})/g);

  return (
    <>
      {parts.map((part, i) => {
        const m = /^\{(\w+)\}$/.exec(part);

        return <span key={i}>{m && m[1] in values ? values[m[1]] : part}</span>;
      })}
    </>
  );
}
