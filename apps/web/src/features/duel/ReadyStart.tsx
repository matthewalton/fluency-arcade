import { useTranslations } from "next-intl";
import { useEffect, useEffectEvent, useRef } from "react";

import { Button } from "../../components/ui/Button";

import styles from "./game.module.css";

/** The ready screen: one START button, pressed by click, Enter or Space. */
export function ReadyStart({ onStart }: { onStart: () => void }) {
  const t = useTranslations();

  const ref = useRef<HTMLButtonElement>(null);
  const startFromEffect = useEffectEvent(onStart);

  useEffect(() => {
    ref.current?.focus({ preventScroll: true });

    // Enter also works when focus has wandered off the button.
    const onKey = (e: globalThis.KeyboardEvent) => {
      if (e.key !== "Enter" || e.repeat) {
        return;
      }

      if (
        e.target instanceof HTMLElement &&
        e.target.closest("button, input, a, textarea, select")
      ) {
        return;
      }

      e.preventDefault();
      startFromEffect();
    };

    window.addEventListener("keydown", onKey);

    return () => window.removeEventListener("keydown", onKey);
  }, []);

  return (
    <div className={styles.ready}>
      <Button
        ref={ref}
        variant="primary"
        className={`${styles.goldButton} ${styles.startButton}`}
        onClick={onStart}
      >
        {t("start")}
      </Button>
      <span className={styles.readyHint}>{t("pressEnter")}</span>
    </div>
  );
}
