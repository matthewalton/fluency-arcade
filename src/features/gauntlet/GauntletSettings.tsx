"use client";

import { useId } from "react";

import { GAUNTLET, GAUNTLET_MODES } from "@/config/game";
import type { SoloSettings } from "@/features/single-player/soloSettings";
import { fill } from "@/i18n/fill";
import { useStrings } from "@/i18n/StringsProvider";

import { HowToStep } from "../../components/HowToParts";
import { ToggleGroup } from "../../components/ui/ToggleGroup";
import { GameTiles, ModeHearts } from "./GauntletParts";

import t from "../../components/title.module.css";
import g from "./gauntlet.module.css";

/**
 * Gauntlet's options and how-to panel (round 38, option A2): the NORMAL /
 * ULTRA switch and HOW TO PLAY. No direction or difficulty: every run climbs
 * the same ladder. Placed like a minigame's settings, in the desktop side
 * column or the phone and tablet SETTINGS dialog.
 */
export function GauntletSettings({
  settings,
  place,
}: {
  settings: SoloSettings;
  place: "side" | "dialog";
}) {
  const strings = useStrings();
  const s = strings.gauntlet;

  const howToId = useId();
  const Heading = place === "side" ? "h2" : "h3";

  return (
    <div
      className={`${t.settings} ${place === "side" ? t.settingsSide : t.settingsDialog}`}
    >
      <div className={t.difficulty}>
        {place === "side" && (
          <span className={t.difficultyLabel} aria-hidden="true">
            {s.modeLabel.toUpperCase()}
          </span>
        )}
        <ToggleGroup
          label={s.modeLabel}
          options={GAUNTLET_MODES}
          value={settings.gauntletMode}
          onValueChange={settings.setGauntletMode}
          className={t.difficultySwitch}
          optionClassName={() => `${t.difficultyOption} ${g.modeOption}`}
          renderOption={(mode) => (
            <>
              <ModeHearts mode={mode} className={g.optionHearts} />
              {s.modes[mode]}
            </>
          )}
        />
      </div>

      <section className={t.howTo} aria-labelledby={howToId}>
        <Heading id={howToId} className={t.howToTitle}>
          {strings.title.howTo}
        </Heading>
        <ol className={t.steps}>
          <HowToStep
            n={1}
            visual={
              <GameTiles
                games={["word-strike", "gap-guard", "listening"]}
                className={g.stepTile}
              />
            }
            text={s.steps[0]}
          />
          <HowToStep
            n={2}
            visual={<ModeHearts mode="normal" className={g.stepHearts} />}
            text={s.steps[1]}
          />
          <HowToStep
            n={3}
            visual={
              <span className={g.stepLadder} aria-hidden="true">
                <span />
                <span />
                <span />
              </span>
            }
            text={fill(s.steps[2], {
              easy: GAUNTLET.easyRounds,
              normal: GAUNTLET.normalRounds,
            })}
          />
        </ol>
        <ul className={t.rules}>
          {s.rules.map((r) => (
            <li key={r}>{fill(r, GAUNTLET.hearts)}</li>
          ))}
        </ul>
      </section>
    </div>
  );
}
