"use client";

import { useRef } from "react";

import { playPressSound } from "@/features/sound/sound";
import { gameCards, type GamePick, toggleTick } from "@/game/gameCards";
import type { VersusMinigameId } from "@/game/minigames/shared/ids";
import { useStrings } from "@/i18n/StringsProvider";
import { useArrowFocus } from "@/lib/useArrowFocus";

import { GameIcon } from "../../components/icons/GameIcon";
import { Button } from "../../components/ui/Button";

import g from "./versusPick.module.css";

/**
 * The Versus game grid (round 37, VsPickD): a card per versus minigame and
 * RANDOM last. Pressing a game picks it; pressing RANDOM picks RANDOM, and
 * pressing it again goes back to one game. While RANDOM is picked, pressing a
 * game ticks or unticks it, at least two staying ticked. A game with nothing
 * to deal is greyed. The arrow keys move between cards by where they sit on
 * screen (`useArrowFocus`, skipping greyed cards), Enter or Space
 * presses one; the grid is one Tab stop, on the picked card.
 */
export function GameCards({
  value,
  ticked,
  dealable,
  speaks,
  onPick,
  onTick,
  light,
}: {
  value: GamePick;
  ticked: readonly VersusMinigameId[];
  dealable: (m: VersusMinigameId) => boolean;
  /** The browser has a voice for the pack's language: LISTENING's card shows. */
  speaks: boolean;
  onPick: (pick: GamePick) => void;
  onTick: (ticked: VersusMinigameId[]) => void;
  /** Ink on white, for the room settings dialog. */
  light?: boolean;
}) {
  const strings = useStrings();

  const random = value === "random";
  const gridRef = useRef<HTMLDivElement>(null);

  useArrowFocus(gridRef);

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
    <div
      ref={gridRef}
      role={random ? "group" : "radiogroup"}
      aria-label={random ? strings.versus.gamesAria : strings.modesLabel}
      className={`${g.grid} ${light ? g.light : ""}`}
    >
      {gameCards({ pick: value, ticked, dealable, speaks }).map((c) => {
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
            <CardTick tick={c.tick} />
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

/** RANDOM's tick box in a card's corner; its space is kept while hidden. */
function CardTick({ tick }: { tick: "hidden" | "on" | "off" }) {
  return (
    <span
      className={`${g.tick} ${tick === "hidden" ? g.tickHidden : ""}`}
      aria-hidden="true"
    >
      {tick === "on" && (
        <svg
          className={g.tickMark}
          viewBox="0 0 7 6"
          shapeRendering="crispEdges"
        >
          <path d="M0 2h1v1h-1zM1 3h1v1h-1zM2 4h1v1h-1zM3 3h1v1h-1zM4 2h1v1h-1zM5 1h1v1h-1zM6 0h1v1h-1z" />
        </svg>
      )}
    </span>
  );
}
