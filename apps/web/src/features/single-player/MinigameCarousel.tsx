import type { GauntletMode } from "@fluency-arcade/core/features/gauntlet/gauntlet";
import type { MinigameOptions } from "@fluency-arcade/core/game/types";
import type { LanguagePack, PackShell } from "@fluency-arcade/core/packs/types";
import { useTranslations } from "next-intl";
import type { CSSProperties, Ref } from "react";

import type { useSwipe } from "@/lib/useSwipe";

import { Button } from "../../components/ui/Button";
import { GauntletCard } from "../gauntlet/GauntletCard";
import { MinigameCard } from "./MinigameCard";
import { cardName, GAUNTLET_ID, type SoloCard } from "./soloCards";

import tm from "../../components/title.module.css";

/**
 * The phone and tablet carousel of the Gauntlet and minigame cards: the active card in the
 * middle and its neighbours peeking out dark at its sides. On a desktop CSS
 * shows only the active card.
 */
export function MinigameCarousel({
  pack,
  content,
  cards,
  activeIndex,
  opts,
  mode,
  swipe,
  playRef,
  onPick,
  onPlay,
}: {
  pack: PackShell;
  content: LanguagePack | null;
  cards: SoloCard[];
  activeIndex: number;
  opts: MinigameOptions;
  /** The Gauntlet mode picked, whose hearts its card shows. */
  mode: GauntletMode;
  swipe: ReturnType<typeof useSwipe>;
  playRef: Ref<HTMLButtonElement>;
  onPick: (index: number) => void;
  onPlay: (id: string) => void;
}) {
  const t = useTranslations();

  return (
    <div className={tm.carousel} {...swipe}>
      <div
        className={tm.track}
        style={{ "--index": activeIndex } as CSSProperties}
      >
        {cards.map((m, i) => {
          if (i === activeIndex) {
            return m.id === GAUNTLET_ID ? (
              <GauntletCard
                key={m.id}
                mode={mode}
                ready={content != null}
                playRef={playRef}
                onPlay={() => onPlay(m.id)}
              />
            ) : (
              <MinigameCard
                key={m.id}
                pack={pack}
                content={content}
                minigame={m}
                opts={opts}
                playRef={playRef}
                onPlay={onPlay}
              />
            );
          }

          const name = cardName(m, t);

          return (
            <Button
              key={m.id}
              // The name sits on the edge nearest the active card, where the card peeks out.
              className={`${tm.peek} ${i > activeIndex ? tm.peekNext : tm.peekPrev}`}
              aria-label={t("title.choose", { name })}
              // Cards further off sit off screen: Tab skips them.
              tabIndex={Math.abs(i - activeIndex) === 1 ? undefined : -1}
              onClick={() => onPick(i)}
            >
              <span className={tm.peekName}>{name.toUpperCase()}</span>
            </Button>
          );
        })}
      </div>
    </div>
  );
}
