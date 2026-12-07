"use client";

import type { RoomChoice } from "@fluency-arcade/core/features/versus/versusRounds";
import type { LanguagePack, PackShell } from "@fluency-arcade/core/packs/types";
import { useTranslations } from "next-intl";
import { useState } from "react";

import { useSpeaks } from "@/features/sound/useVoices";

import { DirectionLabel } from "../../components/DirectionLabel";
import { Button } from "../../components/ui/Button";
import { Dialog } from "../../components/ui/Dialog";
import { PickSettings } from "../single-player/PickSettings";
import { GameCards } from "./GameCards";
import { useRoomChoice } from "./useRoomChoice";

import v from "./versus.module.css";
import g from "./versusPick.module.css";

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
  const t = useTranslations();

  const [open, setOpen] = useState(false);
  const { base, target } = pack.meta;
  const [from, to] =
    settings.direction === "toTarget" ? [base, target] : [target, base];

  return (
    <div className={v.settingsRow}>
      <span className={v.settings}>
        {label && <span className={v.settingsLabel}>{label}</span>}
        {settings.random && `${t("versus.random")} · `}
        {t(`modes.${settings.minigame}`).toUpperCase()} ·{" "}
        {settings.minigame === "word-strike" && (
          <>
            <DirectionLabel from={from} to={to} /> ·{" "}
          </>
        )}
        {settings.minigame === "typing-race" &&
          `${t(`race.texts.${settings.raceText}`)} · `}
        {t(`difficulty.names.${settings.difficulty}`)}
      </span>
      {onChange && (
        <Button
          variant="outlined"
          className={v.changeButton}
          aria-label={t("versus.changeAria")}
          aria-haspopup="dialog"
          onClick={() => setOpen(true)}
        >
          {t("versus.change")}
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
 * The room settings dialog (round 37, VsPickDDialogDesk): the Versus area's
 * game grid and settings panel, with DONE in place of CREATE ROOM. Each change
 * goes to the server at once and shows straight away (RANDOM's drawn game once
 * the server replies); the difficulty, direction and ticks also become the
 * remembered ones, as in the Versus area.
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
  const t = useTranslations();

  const speaks = useSpeaks(pack.meta.target.code);
  const { shown, picked, ticks, dealable, send, pick, tick } = useRoomChoice(
    settings,
    content,
    speaks,
    onChange,
  );

  return (
    <Dialog
      title={t("versus.settingsTitle")}
      closeLabel={t("title.close")}
      onClose={onClose}
      className={g.dialogFrame}
    >
      <div className={g.dialogBody}>
        <section className={g.games} aria-labelledby="room-game">
          <h3 id="room-game" className={g.gamesTitle}>
            {t("versus.game")}
          </h3>
          <div className={g.scroll}>
            <GameCards
              light
              value={picked}
              ticked={ticks(shown)}
              dealable={dealable}
              onPick={pick}
              onTick={tick}
            />
          </div>
        </section>
        <PickSettings
          pack={pack}
          difficulty={shown.difficulty}
          direction={shown.direction}
          showDirection={
            shown.random
              ? ticks(shown).includes("word-strike")
              : shown.minigame === "word-strike"
          }
          onDifficulty={(difficulty) => {
            send({ ...shown, difficulty });
          }}
          onDirection={(direction) => {
            send({ ...shown, direction });
          }}
          raceText={shown.raceText}
          showRaceText={
            shown.random
              ? ticks(shown).includes("typing-race")
              : shown.minigame === "typing-race"
          }
          onRaceText={(raceText) => {
            send({ ...shown, raceText });
          }}
        >
          <Button variant="primary" className={g.go} onClick={onClose}>
            {t("versus.done")}
          </Button>
        </PickSettings>
      </div>
    </Dialog>
  );
}
