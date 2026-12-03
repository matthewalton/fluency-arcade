"use client";

import { useState } from "react";

import { canDeal, type RoomChoice } from "@/game/versusRounds";
import { strings } from "@/i18n/strings";
import type { LanguagePack, PackShell } from "@/packs/types";

import { DirectionLabel } from "./DirectionLabel";
import { GamePicker } from "./GamePicker";
import { DifficultySwitch, DirectionSwitch } from "./SettingsSwitches";
import { Button } from "./ui/Button";
import { Dialog } from "./ui/Dialog";
import { useRoomChoice } from "./useRoomChoice";

import t from "./title.module.css";
import v from "./versus.module.css";

/**
 * The room's settings in one line: RANDOM (when the game is drawn) · game ·
 * direction (Word Strike only) · difficulty, under an optional label (NEXT at game over). When `onChange`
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
  settings: RoomChoice;
  pack: PackShell;
  /** The pack with its words and gaps; until it loads, every game is taken to be dealable. */
  content: LanguagePack | null;
  label?: string;
  onChange?: (settings: RoomChoice) => Promise<void>;
}) {
  const [open, setOpen] = useState(false);
  const { base, target } = pack.meta;
  const [from, to] =
    settings.direction === "toTarget" ? [base, target] : [target, base];

  return (
    <div className={v.settingsRow}>
      <span className={v.settings}>
        {label && <span className={v.settingsLabel}>{label}</span>}
        {settings.random && `${strings.versus.random} · `}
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
 * how-to): the game switch with RANDOM and its game chips, the difficulty and
 * direction switches, and DONE. Each change goes to the server at once and
 * shows straight away (RANDOM's drawn game once the server replies); the
 * difficulty, direction and ticks also become the remembered ones, as in the
 * Versus area.
 */
function RoomSettingsDialog({
  settings,
  pack,
  content,
  onChange,
  onClose,
}: {
  settings: RoomChoice;
  pack: PackShell;
  content: LanguagePack | null;
  onChange: (settings: RoomChoice) => Promise<void>;
  onClose: () => void;
}) {
  const { shown, picked, ticks, send, pick, tick } = useRoomChoice(
    settings,
    content,
    onChange,
  );

  return (
    <Dialog
      title={strings.versus.settingsTitle}
      closeLabel={strings.title.close}
      onClose={onClose}
      className={t.settingsDialogFrame}
    >
      <div className={`${t.settings} ${t.settingsDialog}`}>
        <GamePicker
          value={picked}
          ticked={ticks(shown)}
          dealable={(m) =>
            !content || canDeal(content, { ...shown, minigame: m })
          }
          onPick={pick}
          onTick={tick}
        />
        <DifficultySwitch
          value={shown.difficulty}
          onChange={(difficulty) => {
            send({ ...shown, difficulty });
          }}
        />
        {(shown.random
          ? ticks(shown).includes("word-strike")
          : shown.minigame === "word-strike") && (
          <DirectionSwitch
            pack={pack}
            value={shown.direction}
            onChange={(direction) => {
              send({ ...shown, direction });
            }}
          />
        )}
        <Button variant="primary" className={v.doneButton} onClick={onClose}>
          {strings.versus.done}
        </Button>
      </div>
    </Dialog>
  );
}
