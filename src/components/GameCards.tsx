"use client";

import type { KeyboardEvent } from "react";

import { gameCards, type GamePick, toggleTick } from "@/game/gameCards";
import type { VersusMinigameId } from "@/game/minigames/ids";
import { arrowStep, nearestTile } from "@/game/minigames/nearestTile";
import { strings } from "@/i18n/strings";
import { playPressSound } from "@/lib/sound";

import { GameIcon } from "./GameIcon";
import { Button } from "./ui/Button";

import g from "./versusPick.module.css";

/**
 * Arrow keys move focus to the nearest card that way, by where the cards sit
 * on screen. Hand-rolled because Radix's roving focus moves along one line
 * only, and the grid reflows from four columns to three on a phone.
 */
function moveFocus(e: KeyboardEvent<HTMLDivElement>) {
  const step = arrowStep(e.key);
  const cards = [
    ...e.currentTarget.querySelectorAll<HTMLButtonElement>("button:enabled"),
  ];
  const here = cards.find((b) => b === document.activeElement);

  if (!step || !here) {
    return;
  }

  e.preventDefault();
  const at = (b: HTMLButtonElement) => ({ b, x: b.offsetLeft, y: b.offsetTop });

  nearestTile(
    step,
    at(here),
    cards.filter((b) => b !== here).map(at),
  )?.b.focus();
}

/**
 * The Versus game grid (round 37, VsPickD): a card per versus minigame and
 * RANDOM last. Pressing a game picks it; pressing RANDOM picks RANDOM, and
 * pressing it again goes back to one game. While RANDOM is picked, pressing a
 * game ticks or unticks it, at least two staying ticked. A game with nothing
 * to deal is greyed. The arrow keys move between cards, Enter or Space
 * presses one; the grid is one Tab stop, on the picked card.
 */
export function GameCards({
  value,
  ticked,
  dealable,
  onPick,
  onTick,
  light,
}: {
  value: GamePick;
  ticked: readonly VersusMinigameId[];
  dealable: (m: VersusMinigameId) => boolean;
  onPick: (pick: GamePick) => void;
  onTick: (ticked: VersusMinigameId[]) => void;
  /** Ink on white, for the room settings dialog. */
  light?: boolean;
}) {
  const random = value === "random";

  const press = (pick: GamePick) => {
    if (pick === "random" || !random) {
      playPressSound("toggle");
      onPick(pick);

      return;
    }

    const next = toggleTick(ticked, pick);

    if (next) {
      playPressSound("toggle");
      onTick(next);
    }
  };

  return (
    // eslint-disable-next-line jsx-a11y/no-static-element-interactions -- the grid's role is a group or radiogroup (set at run time, so the rule can't see it); its keydown moves focus between the cards inside.
    <div
      role={random ? "group" : "radiogroup"}
      aria-label={random ? strings.versus.gamesAria : strings.modesLabel}
      className={`${g.grid} ${light ? g.light : ""}`}
      onKeyDown={moveFocus}
    >
      {gameCards({ pick: value, ticked, dealable }).map((c) => {
        const asTick = c.tick !== "hidden";

        return (
          <Button
            key={c.pick}
            silent
            // A ticked game is a checkbox, RANDOM while picked a pressed button, any other card a radio.
            role={asTick ? "checkbox" : random ? undefined : "radio"}
            aria-checked={asTick ? c.tick === "on" : random ? undefined : c.on}
            aria-pressed={random && !asTick ? true : undefined}
            disabled={c.disabled}
            tabIndex={c.on ? 0 : -1}
            className={`${g.card} ${c.on ? g.on : ""} ${c.tick === "on" ? g.ticked : ""}`}
            onClick={() => {
              press(c.pick);
            }}
          >
            <GameIcon pick={c.pick} className={g.icon} />
            <span
              className={`${g.tick} ${asTick ? "" : g.tickHidden}`}
              aria-hidden="true"
            >
              {c.tick === "on" && (
                <svg
                  className={g.tickMark}
                  viewBox="0 0 7 6"
                  shapeRendering="crispEdges"
                >
                  <path d="M0 2h1v1h-1zM1 3h1v1h-1zM2 4h1v1h-1zM3 3h1v1h-1zM4 2h1v1h-1zM5 1h1v1h-1zM6 0h1v1h-1z" />
                </svg>
              )}
            </span>
            <span className={g.name}>
              {c.pick === "random"
                ? strings.versus.random
                : strings.modes[c.pick].toUpperCase()}
            </span>
          </Button>
        );
      })}
    </div>
  );
}
