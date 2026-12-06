"use client";

import { GAUNTLET, GAUNTLET_MODES } from "@fluency-arcade/core/config/game";
import { useTranslations } from "next-intl";
import { useId } from "react";

import type { SoloSettings } from "@/features/single-player/soloSettings";

import { HowToStep } from "../../components/HowToParts";
import { ToggleGroup } from "../../components/ui/ToggleGroup";
import { GameTiles, ModeHearts } from "./GauntletParts";

import tm from "../../components/title.module.css";
import g from "./gauntlet.module.css";

/** The rules under the how-to steps, by message key. */
const RULES = ["gauntlet.rules.0", "gauntlet.rules.1"] as const;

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
  const t = useTranslations();

  const howToId = useId();
  const Heading = place === "side" ? "h2" : "h3";

  return (
    <div
      className={`${tm.settings} ${place === "side" ? tm.settingsSide : tm.settingsDialog}`}
    >
      <div className={tm.difficulty}>
        {place === "side" && (
          <span className={tm.difficultyLabel} aria-hidden="true">
            {t("gauntlet.modeLabel").toUpperCase()}
          </span>
        )}
        <ToggleGroup
          label={t("gauntlet.modeLabel")}
          options={GAUNTLET_MODES}
          value={settings.gauntletMode}
          onValueChange={settings.setGauntletMode}
          className={tm.difficultySwitch}
          optionClassName={() => `${tm.difficultyOption} ${g.modeOption}`}
          renderOption={(mode) => (
            <>
              <ModeHearts mode={mode} className={g.optionHearts} />
              {t(`gauntlet.modes.${mode}`)}
            </>
          )}
        />
      </div>

      <section className={tm.howTo} aria-labelledby={howToId}>
        <Heading id={howToId} className={tm.howToTitle}>
          {t("title.howTo")}
        </Heading>
        <ol className={tm.steps}>
          <HowToStep
            n={1}
            visual={
              <GameTiles
                games={["word-strike", "gap-guard", "listening"]}
                className={g.stepTile}
              />
            }
            text={t("gauntlet.steps.0")}
          />
          <HowToStep
            n={2}
            visual={<ModeHearts mode="normal" className={g.stepHearts} />}
            text={t("gauntlet.steps.1")}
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
            text={t("gauntlet.steps.2", {
              easy: GAUNTLET.easyRounds,
              normal: GAUNTLET.normalRounds,
            })}
          />
        </ol>
        <ul className={tm.rules}>
          {RULES.map((rule) => (
            <li key={rule}>{t(rule, GAUNTLET.hearts)}</li>
          ))}
        </ul>
      </section>
    </div>
  );
}
