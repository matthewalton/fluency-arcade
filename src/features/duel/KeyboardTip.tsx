"use client";

import { useRef } from "react";

import { fill, strings } from "@/i18n/strings";

import { Button } from "../../components/ui/Button";
import { Dialog } from "../../components/ui/Dialog";

import k from "./keyboard.module.css";

/**
 * The one-time keyboard tip before the first game typed in a language with a
 * keyboard of its own: how to add it on iPhone and Android. GOT IT, Escape
 * and × all close it, and the game's countdown starts after. Nothing shows
 * while `language` is null.
 */
export function KeyboardTip({
  language,
  onDone,
}: {
  /** The answer language's name, e.g. "Korean"; null while the tip is closed. */
  language: string | null;
  onDone: () => void;
}) {
  const done = useRef<HTMLButtonElement>(null);
  const s = strings.keyboardTip;

  if (language == null) {
    return null;
  }

  const steps = (template: string) => fill(template, { language });

  return (
    <Dialog
      title={steps(s.title).toUpperCase()}
      closeLabel={s.close}
      onClose={onDone}
      className={k.tip}
      initialFocus={done}
    >
      <p className={k.tipText}>{steps(s.lead)}</p>
      <section className={k.tipSection}>
        <h3 className={k.tipHeading}>{s.iphone}</h3>
        <p className={k.tipText}>{steps(s.iphoneSteps)}</p>
      </section>
      <section className={k.tipSection}>
        <h3 className={k.tipHeading}>{s.android}</h3>
        <p className={k.tipText}>{steps(s.androidSteps)}</p>
      </section>
      <p className={k.tipText}>{s.switchKeys}</p>
      <Button
        ref={done}
        variant="primary"
        className={k.tipDone}
        onClick={onDone}
      >
        {s.done}
      </Button>
    </Dialog>
  );
}
