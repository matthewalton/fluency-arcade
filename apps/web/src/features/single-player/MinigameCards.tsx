"use client";

import type { LanguagePack, PackShell } from "@fluency-arcade/core/packs/types";
import { useTranslations } from "next-intl";
import { useState } from "react";

import { activeCardIndex } from "@/features/single-player/singlePlayerCards";
import type { SoloSettings } from "@/features/single-player/soloSettings";
import type { Translator } from "@/i18n/translator";
import { stepIndex } from "@/lib/swipe";
import { useSwipe } from "@/lib/useSwipe";

import { CreditsLink } from "../legal/CreditsLink";
import { SettingsButton } from "../settings/SettingsButton";
import { SettingsDialog } from "../settings/SettingsDialog";
import { CarouselBar } from "./CarouselBar";
import { MinigameCarousel } from "./MinigameCarousel";
import { MinigameSide } from "./MinigameSide";
import { GAUNTLET_ID, type SoloCard } from "./soloCards";
import { useCardFocus } from "./useCardFocus";
import { useCardKeys } from "./useCardKeys";

import tm from "../../components/title.module.css";

type Props = {
  pack: PackShell;
  /** The pack with its words and gaps; previews wait for it (their boxes keep their size). */
  content: LanguagePack | null;
  /** Gauntlet's card first, then each minigame the pack has content for. */
  cards: SoloCard[];
  initialId: string;
  settings: SoloSettings;
  onPlay: (id: string) => void;
};

/** What the SETTINGS button shows: Gauntlet's mode, or the difficulty for a minigame that has one. */
function settingShown(
  card: SoloCard,
  settings: SoloSettings,
  t: Translator,
): string | null {
  if (card.id === GAUNTLET_ID) {
    return t(`gauntlet.modes.${settings.gauntletMode}`);
  }

  return card.usesDifficulty
    ? t(`difficulty.names.${settings.difficulty}`)
    : null;
}

/**
 * The Single player area's contents: the Gauntlet card and the minigame
 * cards, one of them the active card, with its settings and how-to panel.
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
  cards,
  initialId,
  settings,
  onPlay,
}: Props) {
  const t = useTranslations();

  const [activeIndex, setActiveIndex] = useState(() =>
    activeCardIndex(cards, initialId),
  );
  const [settingsOpen, setSettingsOpen] = useState(false);
  const { direction, difficulty } = settings;
  const active = cards[activeIndex];
  const { listButtons, playButton } = useCardFocus(activeIndex);

  const step = (delta: 1 | -1) =>
    setActiveIndex((i) => stepIndex(i, delta, cards.length));

  // A touch swipe on the carousel moves like the arrow keys; off while the
  // settings dialog is open, and with one card there is nowhere to go.
  const swipe = useSwipe(step, !settingsOpen && cards.length > 1);

  useCardKeys({
    enabled: !settingsOpen,
    active,
    count: cards.length,
    settings,
    step,
    pick: setActiveIndex,
    onPlay,
  });

  return (
    <main className={tm.single}>
      <MinigameSide
        pack={pack}
        content={content}
        cards={cards}
        activeIndex={activeIndex}
        settings={settings}
        settingsOpen={settingsOpen}
        buttons={listButtons}
        onPick={setActiveIndex}
      />

      <SettingsButton
        value={settingShown(active, settings, t)}
        onOpen={() => setSettingsOpen(true)}
      />

      <MinigameCarousel
        pack={pack}
        content={content}
        cards={cards}
        activeIndex={activeIndex}
        opts={{ direction, difficulty }}
        mode={settings.gauntletMode}
        swipe={swipe}
        playRef={playButton}
        onPick={setActiveIndex}
        onPlay={onPlay}
      />

      {cards.length > 1 && (
        <CarouselBar
          ids={cards.map((m) => m.id)}
          activeIndex={activeIndex}
          step={step}
        />
      )}

      <CreditsLink pack={pack} className={tm.credits} />

      {settingsOpen && (
        <SettingsDialog
          pack={pack}
          content={content}
          card={active}
          settings={settings}
          onClose={() => setSettingsOpen(false)}
        />
      )}
    </main>
  );
}
