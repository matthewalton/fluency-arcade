"use client";

import { type CSSProperties, useEffect, useRef, useState } from "react";

import { DIFFICULTIES } from "@/config/game";
import type { Minigame } from "@/game/types";
import { fill, strings } from "@/i18n/strings";
import { activeCardIndex } from "@/lib/singlePlayerCards";
import type { SoloSettings } from "@/lib/soloSettings";
import { stepIndex } from "@/lib/swipe";
import { useSwipe } from "@/lib/useSwipe";
import type { LanguagePack, PackShell } from "@/packs/types";

import { CreditsLink } from "./CreditsLink";
import { MinigameSettings } from "./MinigameSettings";
import { Button } from "./ui/Button";
import { Dialog } from "./ui/Dialog";
import { Panel } from "./ui/Panel";

import t from "./title.module.css";

/** Pixel sliders, the SETTINGS button's icon. */
function SlidersIcon() {
  return (
    <svg
      className={t.settingsIcon}
      viewBox="0 0 9 9"
      shapeRendering="crispEdges"
      aria-hidden="true"
    >
      <path
        fill="currentColor"
        d="M0 1h9v1h-9zM0 4h9v1h-9zM0 7h9v1h-9zM2 0h2v3h-2zM5 3h2v3h-2zM3 6h2v3h-2z"
      />
    </svg>
  );
}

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
 * Keys: ← → and the number keys choose a card, ↑ ↓ change the difficulty,
 * Enter plays. A swipe moves like ← →, and the carousel stops at the first
 * and last card.
 */
export function MinigameCards({
  pack,
  content,
  minigames,
  initialId,
  settings,
  onPlay,
}: {
  pack: PackShell;
  /** The pack with its words and gaps; previews wait for it (their boxes keep their size). */
  content: LanguagePack | null;
  minigames: Minigame[];
  initialId: string;
  settings: SoloSettings;
  onPlay: (id: string) => void;
}) {
  const [activeIndex, setActiveIndex] = useState(() =>
    activeCardIndex(minigames, initialId),
  );
  const [settingsOpen, setSettingsOpen] = useState(false);
  const { difficulty, setDifficulty } = settings;
  const opts = { direction: settings.direction, difficulty };
  const active = minigames[activeIndex];
  const activeName = strings.modes[active.id] ?? active.id;
  const listButtons = useRef<(HTMLButtonElement | null)[]>([]);
  const playButton = useRef<HTMLButtonElement>(null);
  // The card focus last followed; the first render moves no focus.
  const shownIndex = useRef(activeIndex);

  // Focus follows the active card when it changes: from one minigame button
  // in the side column to the next, or onto the new card's PLAY when the
  // focused control left with the old card (its PLAY, a pressed peeking card).
  useEffect(() => {
    if (shownIndex.current === activeIndex) {
      return;
    }

    shownIndex.current = activeIndex;
    const focused = document.activeElement;
    const target = listButtons.current[activeIndex];

    if (
      target &&
      focused !== target &&
      listButtons.current.includes(focused as HTMLButtonElement)
    ) {
      target.focus({ preventScroll: true });
    } else if (!focused || focused === document.body) {
      playButton.current?.focus({ preventScroll: true });
    }
  }, [activeIndex]);

  const step = (delta: 1 | -1) =>
    setActiveIndex((i) => stepIndex(i, delta, minigames.length));

  // A touch swipe on the carousel moves like the arrow keys; off while the
  // settings dialog is open, and with one minigame there is nowhere to go.
  const swipe = useSwipe(step, !settingsOpen && minigames.length > 1);

  // Up and down move along the switch and stop at its ends.
  const stepDifficulty = (delta: number) => {
    const i = DIFFICULTIES.indexOf(difficulty) + delta;

    if (i >= 0 && i < DIFFICULTIES.length) {
      setDifficulty(DIFFICULTIES[i]);
    }
  };

  // Arrow keys move between cards, up and down change the difficulty, Enter
  // plays (unless a control has focus, which handles Enter itself), number
  // keys pick a card directly. Keys a control already used (the difficulty
  // switch's arrows, opening a menu) and keys inside an open menu or dialog
  // are left alone.
  useEffect(() => {
    if (settingsOpen) {
      return;
    }

    const onKey = (e: KeyboardEvent) => {
      if (e.altKey || e.ctrlKey || e.metaKey || e.defaultPrevented) {
        return;
      }

      if (
        e.target instanceof Element &&
        e.target.closest('[role="menu"], [role="dialog"]')
      ) {
        return;
      }

      const onControl =
        e.target instanceof Element && e.target.closest("button, input, a");

      if (e.key === "ArrowRight") {
        step(1);
      } else if (e.key === "ArrowLeft") {
        step(-1);
      } else if (
        (e.key === "ArrowUp" || e.key === "ArrowDown") &&
        active.usesDifficulty
      ) {
        e.preventDefault();
        stepDifficulty(e.key === "ArrowUp" ? 1 : -1);
      } else if (e.key === "Enter" && !onControl) {
        onPlay(active.id);
      } else if (/^[1-9]$/.test(e.key) && Number(e.key) <= minigames.length) {
        setActiveIndex(Number(e.key) - 1);
      }
    };

    window.addEventListener("keydown", onKey);

    return () => window.removeEventListener("keydown", onKey);
  });

  return (
    <div className={t.single}>
      <div className={t.side}>
        <div className={t.minigameList}>
          {minigames.map((m, i) => (
            <Button
              key={m.id}
              ref={(el) => {
                listButtons.current[i] = el;
              }}
              className={t.minigameButton}
              aria-pressed={i === activeIndex}
              onClick={() => setActiveIndex(i)}
            >
              {(strings.modes[m.id] ?? m.id).toUpperCase()}
            </Button>
          ))}
        </div>
        {/* Hidden under the dialog's copy while it is open (only on a phone or
            tablet, where the side column never shows), so a difficulty change
            plays one toggle sound, not two. */}
        {!settingsOpen && (
          <MinigameSettings
            pack={pack}
            content={content}
            minigame={active}
            settings={settings}
            place="side"
          />
        )}
      </div>

      <Button
        className={t.settingsButton}
        aria-haspopup="dialog"
        onClick={() => setSettingsOpen(true)}
      >
        <SlidersIcon />
        {strings.title.settings}
        {active.usesDifficulty && (
          <span className={t.settingsValue}>
            {strings.difficulty.names[difficulty]}
          </span>
        )}
      </Button>

      <div className={t.carousel} {...swipe}>
        <div
          className={t.track}
          style={{ "--index": activeIndex } as CSSProperties}
        >
          {minigames.map((m, i) => {
            const name = strings.modes[m.id] ?? m.id;

            if (i !== activeIndex) {
              return (
                <Button
                  key={m.id}
                  // The name sits on the edge nearest the active card, where the card peeks out.
                  className={`${t.peek} ${i > activeIndex ? t.peekNext : t.peekPrev}`}
                  aria-label={fill(strings.title.choose, { name })}
                  onClick={() => setActiveIndex(i)}
                >
                  <span className={t.peekName}>{name.toUpperCase()}</span>
                </Button>
              );
            }

            const info = strings.minigameInfo[m.id];
            const Preview = m.Preview;

            return (
              <Panel key={m.id} className={t.card} aria-label={name}>
                <div className={t.previewBox}>
                  {content && <Preview pack={content} opts={opts} />}
                </div>
                <h2 className={t.cardName}>{name.toUpperCase()}</h2>
                <p className={t.description}>
                  {fill(info.description, { language: pack.meta.target.name })}
                </p>
                <Button
                  ref={playButton}
                  variant="primary"
                  className={t.play}
                  disabled={!content}
                  onClick={() => onPlay(m.id)}
                >
                  {strings.title.play}
                </Button>
              </Panel>
            );
          })}
        </div>
      </div>

      {minigames.length > 1 && (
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
              total: minigames.length,
            })}
          >
            {minigames.map((m, i) => (
              <span
                key={m.id}
                className={`${t.dot} ${i === activeIndex ? t.dotOn : ""}`}
              />
            ))}
          </span>
          <Button
            variant="icon"
            className={t.navButton}
            aria-label={strings.title.next}
            aria-disabled={activeIndex === minigames.length - 1}
            onClick={() => step(1)}
          >
            &gt;
          </Button>
        </div>
      )}

      <CreditsLink pack={pack} className={t.credits} />

      {settingsOpen && (
        <Dialog
          title={activeName.toUpperCase()}
          closeLabel={strings.title.close}
          onClose={() => setSettingsOpen(false)}
          className={t.settingsDialogFrame}
        >
          <MinigameSettings
            pack={pack}
            content={content}
            minigame={active}
            settings={settings}
            place="dialog"
          />
        </Dialog>
      )}
    </div>
  );
}
