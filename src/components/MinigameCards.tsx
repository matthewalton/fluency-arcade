"use client";

import { useState } from "react";

import type { Minigame } from "@/game/types";
import { activeCardIndex } from "@/lib/singlePlayerCards";
import type { SoloSettings } from "@/lib/soloSettings";
import { stepIndex } from "@/lib/swipe";
import { useSwipe } from "@/lib/useSwipe";
import type { LanguagePack, PackShell } from "@/packs/types";

import { CarouselBar } from "./CarouselBar";
import { CreditsLink } from "./CreditsLink";
import { MinigameCarousel } from "./MinigameCarousel";
import { MinigameSide } from "./MinigameSide";
import { SettingsButton } from "./SettingsButton";
import { SettingsDialog } from "./SettingsDialog";
import { useCardFocus } from "./useCardFocus";
import { useCardKeys } from "./useCardKeys";

import t from "./title.module.css";

type Props = {
  pack: PackShell;
  /** The pack with its words and gaps; previews wait for it (their boxes keep their size). */
  content: LanguagePack | null;
  minigames: Minigame[];
  initialId: string;
  settings: SoloSettings;
  onPlay: (id: string) => void;
};

/**
 * The Single player area's contents: the minigame cards, one of them the
 * active card, with its settings and how-to panel.
 *
 * On a desktop (board LayoutSet, LayoutSetCardDesk) a side column lists the
 * minigames and holds the settings and the how-to panel; the active card
 * fills the rest. On a phone or tablet (LayoutSetSingle*) the cards are a
 * peeking carousel, the active card in the middle and its neighbours dark at
 * its sides, under the SETTINGS button, which opens the settings dialog
 * (LayoutSetDialog*). Both layouts are always rendered; CSS shows one.
 *
 * Keys (`useCardKeys`): on a desktop ↑ ↓ choose a card and ← → change the
 * difficulty; in the carousel ← → choose a card. The number keys choose a
 * card, Enter plays. A swipe moves like ← →, and the carousel stops at the
 * first and last card. Only the two peeking neighbours can take focus.
 */
export function MinigameCards({
  pack,
  content,
  minigames,
  initialId,
  settings,
  onPlay,
}: Props) {
  const [activeIndex, setActiveIndex] = useState(() =>
    activeCardIndex(minigames, initialId),
  );
  const [settingsOpen, setSettingsOpen] = useState(false);
  const { direction, difficulty } = settings;
  const active = minigames[activeIndex];
  const { listButtons, playButton } = useCardFocus(activeIndex);

  const step = (delta: 1 | -1) =>
    setActiveIndex((i) => stepIndex(i, delta, minigames.length));

  // A touch swipe on the carousel moves like the arrow keys; off while the
  // settings dialog is open, and with one minigame there is nowhere to go.
  const swipe = useSwipe(step, !settingsOpen && minigames.length > 1);

  useCardKeys({
    enabled: !settingsOpen,
    active,
    count: minigames.length,
    settings,
    step,
    pick: setActiveIndex,
    onPlay,
  });

  return (
    <div className={t.single}>
      <MinigameSide
        pack={pack}
        content={content}
        minigames={minigames}
        activeIndex={activeIndex}
        settings={settings}
        settingsOpen={settingsOpen}
        buttons={listButtons}
        onPick={setActiveIndex}
      />

      <SettingsButton
        difficulty={active.usesDifficulty ? difficulty : null}
        onOpen={() => setSettingsOpen(true)}
      />

      <MinigameCarousel
        pack={pack}
        content={content}
        minigames={minigames}
        activeIndex={activeIndex}
        opts={{ direction, difficulty }}
        swipe={swipe}
        playRef={playButton}
        onPick={setActiveIndex}
        onPlay={onPlay}
      />

      {minigames.length > 1 && (
        <CarouselBar
          ids={minigames.map((m) => m.id)}
          activeIndex={activeIndex}
          step={step}
        />
      )}

      <CreditsLink pack={pack} className={t.credits} />

      {settingsOpen && (
        <SettingsDialog
          pack={pack}
          content={content}
          minigame={active}
          settings={settings}
          onClose={() => setSettingsOpen(false)}
        />
      )}
    </div>
  );
}
