"use client";

import { useOptimistic, useState, useTransition } from "react";

import {
  VERSUS_MINIGAME_IDS,
  type VersusMinigameId,
} from "@/game/minigames/ids";
import { canDeal, type RoomSettings } from "@/game/versusRounds";
import { strings } from "@/i18n/strings";
import { useSoloSettings } from "@/lib/soloSettings";
import type { LanguagePack, PackShell } from "@/packs/types";

import { DirectionLabel } from "./DirectionLabel";
import { DifficultySwitch, DirectionSwitch } from "./SettingsSwitches";
import { Button } from "./ui/Button";
import { Dialog } from "./ui/Dialog";
import { ToggleGroup } from "./ui/ToggleGroup";

import ar from "./area.module.css";
import t from "./title.module.css";
import v from "./versus.module.css";

/**
 * The room's settings in one line: game · direction (Word Strike only) ·
 * difficulty, under an optional label (NEXT at game over). When `onChange`
 * is given (PLAYER 1, while a change is allowed), CHANGE beside it opens the
 * room settings dialog.
 */
export function RoomSettingsLine({
  settings,
  pack,
  content,
  label,
  onChange,
}: {
  settings: RoomSettings;
  pack: PackShell;
  /** The pack with its words and gaps; until it loads, every game is taken to be dealable. */
  content: LanguagePack | null;
  label?: string;
  onChange?: (settings: RoomSettings) => Promise<void>;
}) {
  const [open, setOpen] = useState(false);
  const { base, target } = pack.meta;
  const [from, to] =
    settings.direction === "toTarget" ? [base, target] : [target, base];

  return (
    <div className={v.settingsRow}>
      <span className={v.settings}>
        {label && <span className={v.settingsLabel}>{label}</span>}
        {strings.modes[settings.minigame].toUpperCase()} ·{" "}
        {settings.minigame === "word-strike" && (
          <>
            <DirectionLabel from={from} to={to} /> ·{" "}
          </>
        )}
        {strings.difficulty.names[settings.difficulty]}
      </span>
      {onChange && (
        <Button
          variant="outlined"
          className={v.changeButton}
          aria-label={strings.versus.changeAria}
          aria-haspopup="dialog"
          onClick={() => setOpen(true)}
        >
          {strings.versus.change}
        </Button>
      )}
      {open && onChange && (
        <RoomSettingsDialog
          settings={settings}
          pack={pack}
          content={content}
          onChange={onChange}
          onClose={() => setOpen(false)}
        />
      )}
    </div>
  );
}

/**
 * The room settings dialog (laid out like LayoutSetDialog*, without the
 * how-to): the game, difficulty and direction switches, and DONE. Each change
 * goes to the server at once and shows straight away; the difficulty and
 * direction also become the remembered ones, as in the Versus area.
 */
function RoomSettingsDialog({
  settings,
  pack,
  content,
  onChange,
  onClose,
}: {
  settings: RoomSettings;
  pack: PackShell;
  content: LanguagePack | null;
  onChange: (settings: RoomSettings) => Promise<void>;
  onClose: () => void;
}) {
  const solo = useSoloSettings();
  const [shown, show] = useOptimistic(settings);
  const [, startTransition] = useTransition();
  const dealable = (s: RoomSettings) => !content || canDeal(content, s);

  const pick = (change: Partial<RoomSettings>) => {
    // Only the three settings go to the server, never the rest of the snapshot.
    const next: RoomSettings = {
      minigame: change.minigame ?? shown.minigame,
      difficulty: change.difficulty ?? shown.difficulty,
      direction: change.direction ?? shown.direction,
    };

    if (
      next.minigame === shown.minigame &&
      next.difficulty === shown.difficulty &&
      next.direction === shown.direction
    ) {
      return;
    }

    // A game with nothing to deal at the new difficulty falls back to Word Strike, as in the Versus area.
    const settled: RoomSettings = dealable(next)
      ? next
      : { ...next, minigame: "word-strike" };

    solo.setDifficulty(settled.difficulty);
    solo.setDirection(settled.direction);
    startTransition(async () => {
      show(settled);
      await onChange(settled);
    });
  };

  return (
    <Dialog
      title={strings.versus.settingsTitle}
      closeLabel={strings.title.close}
      onClose={onClose}
      className={t.settingsDialogFrame}
    >
      <div className={`${t.settings} ${t.settingsDialog}`}>
        <ToggleGroup
          label={strings.modesLabel}
          options={VERSUS_MINIGAME_IDS}
          value={shown.minigame}
          onValueChange={(minigame: VersusMinigameId) => pick({ minigame })}
          isDisabled={(minigame) => !dealable({ ...shown, minigame })}
          className={ar.minigameGrid}
          optionClassName={() => ar.minigameOption}
          renderOption={(m) => strings.modes[m].toUpperCase()}
        />
        <DifficultySwitch
          value={shown.difficulty}
          onChange={(difficulty) => pick({ difficulty })}
        />
        {shown.minigame === "word-strike" && (
          <DirectionSwitch
            pack={pack}
            value={shown.direction}
            onChange={(direction) => pick({ direction })}
          />
        )}
        <Button variant="primary" className={v.doneButton} onClick={onClose}>
          {strings.versus.done}
        </Button>
      </div>
    </Dialog>
  );
}
