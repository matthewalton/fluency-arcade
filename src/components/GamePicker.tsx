"use client";

import {
  VERSUS_MINIGAME_IDS,
  type VersusMinigameId,
} from "@/game/minigames/ids";
import { strings } from "@/i18n/strings";

import { MultiToggleGroup, ToggleGroup } from "./ui/ToggleGroup";

import ar from "./area.module.css";

/** The game switch's options: one game, or RANDOM. */
export type GamePick = VersusMinigameId | "random";

const GAME_PICKS: readonly GamePick[] = [...VERSUS_MINIGAME_IDS, "random"];

/** Whether RANDOM can be picked: it needs two games that can deal. */
export const canPickRandom = (dealable: (m: VersusMinigameId) => boolean) =>
  VERSUS_MINIGAME_IDS.filter(dealable).length >= 2;

/**
 * A versus room's game switch, RANDOM last, and under it RANDOM's game chips:
 * the games it draws from, at least two ticked. A game with nothing to deal
 * can't be picked or ticked. The chip row keeps its space while hidden, so
 * nothing below it moves when RANDOM is picked.
 */
export function GamePicker({
  value,
  ticked,
  dealable,
  onPick,
  onTick,
}: {
  value: GamePick;
  ticked: readonly VersusMinigameId[];
  dealable: (m: VersusMinigameId) => boolean;
  onPick: (pick: GamePick) => void;
  onTick: (ticked: VersusMinigameId[]) => void;
}) {
  return (
    <>
      <ToggleGroup
        label={strings.modesLabel}
        options={GAME_PICKS}
        value={value}
        onValueChange={onPick}
        isDisabled={(p) =>
          p === "random" ? !canPickRandom(dealable) : !dealable(p)
        }
        className={ar.minigameGrid}
        optionClassName={() => ar.minigameOption}
        renderOption={(p) =>
          p === "random"
            ? strings.versus.random
            : strings.modes[p].toUpperCase()
        }
      />
      <div
        className={`${ar.gameChips} ${value === "random" ? "" : ar.gameChipsIdle}`}
      >
        <span className={ar.gameChipsLabel} aria-hidden="true">
          {strings.versus.games}
        </span>
        <MultiToggleGroup
          label={strings.versus.gamesAria}
          options={VERSUS_MINIGAME_IDS}
          value={ticked}
          onValueChange={onTick}
          min={2}
          isDisabled={(m) => !dealable(m)}
          className={ar.gameChipGroup}
          renderOption={(m) => strings.modes[m].toUpperCase()}
        />
      </div>
    </>
  );
}
