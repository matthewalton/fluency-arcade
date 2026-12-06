import { useTranslations } from "next-intl";

import { Button } from "../../components/ui/Button";

import tm from "../../components/title.module.css";

/**
 * Under the carousel: < and > step through the minigame cards, stopping at
 * the first and last, and a dot per card shows which one is active.
 */
export function CarouselBar({
  ids,
  activeIndex,
  step,
}: {
  /** The minigame ids, one dot each. */
  ids: string[];
  activeIndex: number;
  step: (delta: 1 | -1) => void;
}) {
  const t = useTranslations();

  return (
    <div className={tm.carouselBar}>
      <Button
        variant="icon"
        className={tm.navButton}
        aria-label={t("title.previous")}
        // aria-disabled, not disabled, so focus stays on it at the first card.
        aria-disabled={activeIndex === 0}
        onClick={() => step(-1)}
      >
        &lt;
      </Button>
      <span
        className={tm.dots}
        role="img"
        aria-label={t("title.pageOf", {
          n: activeIndex + 1,
          total: ids.length,
        })}
      >
        {ids.map((id, i) => (
          <span
            key={id}
            className={`${tm.dot} ${i === activeIndex ? tm.dotOn : ""}`}
          />
        ))}
      </span>
      <Button
        variant="icon"
        className={tm.navButton}
        aria-label={t("title.next")}
        aria-disabled={activeIndex === ids.length - 1}
        onClick={() => step(1)}
      >
        &gt;
      </Button>
    </div>
  );
}
