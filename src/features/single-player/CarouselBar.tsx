import { fill } from "@/i18n/fill";
import { useStrings } from "@/i18n/StringsProvider";

import { Button } from "../../components/ui/Button";

import t from "../../components/title.module.css";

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
  const strings = useStrings();

  return (
    <div className={t.carouselBar}>
      <Button
        variant="icon"
        className={t.navButton}
        aria-label={strings.title.previous}
        // aria-disabled, not disabled, so focus stays on it at the first card.
        aria-disabled={activeIndex === 0}
        onClick={() => step(-1)}
      >
        &lt;
      </Button>
      <span
        className={t.dots}
        role="img"
        aria-label={fill(strings.title.pageOf, {
          n: activeIndex + 1,
          total: ids.length,
        })}
      >
        {ids.map((id, i) => (
          <span
            key={id}
            className={`${t.dot} ${i === activeIndex ? t.dotOn : ""}`}
          />
        ))}
      </span>
      <Button
        variant="icon"
        className={t.navButton}
        aria-label={strings.title.next}
        aria-disabled={activeIndex === ids.length - 1}
        onClick={() => step(1)}
      >
        &gt;
      </Button>
    </div>
  );
}
