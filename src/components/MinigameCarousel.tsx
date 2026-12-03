import type { CSSProperties, Ref } from "react";

import type { Minigame, MinigameOptions } from "@/game/types";
import { fill, strings } from "@/i18n/strings";
import type { useSwipe } from "@/lib/useSwipe";
import type { LanguagePack, PackShell } from "@/packs/types";

import { MinigameCard } from "./MinigameCard";
import { Button } from "./ui/Button";

import t from "./title.module.css";

/**
 * The phone and tablet carousel of minigame cards: the active card in the
 * middle and its neighbours peeking out dark at its sides. On a desktop CSS
 * shows only the active card.
 */
export function MinigameCarousel({
  pack,
  content,
  minigames,
  activeIndex,
  opts,
  swipe,
  playRef,
  onPick,
  onPlay,
}: {
  pack: PackShell;
  content: LanguagePack | null;
  minigames: Minigame[];
  activeIndex: number;
  opts: MinigameOptions;
  swipe: ReturnType<typeof useSwipe>;
  playRef: Ref<HTMLButtonElement>;
  onPick: (index: number) => void;
  onPlay: (id: string) => void;
}) {
  return (
    <div className={t.carousel} {...swipe}>
      <div
        className={t.track}
        style={{ "--index": activeIndex } as CSSProperties}
      >
        {minigames.map((m, i) => {
          if (i === activeIndex) {
            return (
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

          const name = strings.modes[m.id] ?? m.id;

          return (
            <Button
              key={m.id}
              // The name sits on the edge nearest the active card, where the card peeks out.
              className={`${t.peek} ${i > activeIndex ? t.peekNext : t.peekPrev}`}
              aria-label={fill(strings.title.choose, { name })}
              // Cards further off sit off screen: Tab skips them.
              tabIndex={Math.abs(i - activeIndex) === 1 ? undefined : -1}
              onClick={() => onPick(i)}
            >
              <span className={t.peekName}>{name.toUpperCase()}</span>
            </Button>
          );
        })}
      </div>
    </div>
  );
}
