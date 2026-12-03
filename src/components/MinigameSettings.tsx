"use client";

import { useId } from "react";

import { DIFFICULTIES, RULES } from "@/config/game";
import type { Minigame } from "@/game/types";
import { fill, strings } from "@/i18n/strings";
import type { SoloSettings } from "@/lib/soloSettings";
import { playPressSound } from "@/lib/sound";
import type { LanguagePack, PackShell } from "@/packs/types";

import { DirectionLabel } from "./DirectionLabel";
import { Button } from "./ui/Button";
import { ToggleGroup } from "./ui/ToggleGroup";

import t from "./title.module.css";

/**
 * One minigame's settings and how-to panel: the difficulty switch, the
 * direction switch (Word Strike only) and HOW TO PLAY with its illustrated
 * steps and rules. On a desktop they sit in the Single player area's side
 * column, in light text with the DIFFICULTY label showing (board LayoutSet);
 * on a phone or tablet in the SETTINGS dialog, the how-to on a light panel and
 * the difficulty named for screen readers only (LayoutSetDialog*).
 */
export function MinigameSettings({
  pack,
  content,
  minigame,
  settings,
  place,
}: {
  pack: PackShell;
  /** The pack with its words and gaps; the how-to steps wait for it. */
  content: LanguagePack | null;
  minigame: Minigame;
  settings: SoloSettings;
  place: "side" | "dialog";
}) {
  const { difficulty, direction, setDifficulty, setDirection } = settings;
  const { base, target } = pack.meta;
  const [from, to] = direction === "toTarget" ? [base, target] : [target, base];
  const directionId = useId();
  const howToId = useId();
  const info = strings.minigameInfo[minigame.id];
  const rules = [
    ...strings.sharedRules.map((r) =>
      fill(r, {
        cap: RULES.comboCap,
        hearts: RULES.startHearts,
        step: RULES.fuseStepMs / 1000,
      }),
    ),
    ...info.rules,
  ];
  const HowTo = minigame.HowTo;
  const Heading = place === "side" ? "h2" : "h3";

  return (
    <div
      className={`${t.settings} ${place === "side" ? t.settingsSide : t.settingsDialog}`}
    >
      {minigame.usesDifficulty && (
        <div className={t.difficulty}>
          {place === "side" && (
            <span className={t.difficultyLabel} aria-hidden="true">
              {strings.difficulty.label.toUpperCase()}
            </span>
          )}
          <ToggleGroup
            label={strings.difficulty.label}
            options={DIFFICULTIES}
            value={difficulty}
            onValueChange={setDifficulty}
            className={t.difficultySwitch}
            optionClassName={(d) =>
              `${t.difficultyOption} ${t[`difficulty_${d}`]}`
            }
            renderOption={(d, level) => (
              <>
                <span className={t.difficultyBars} aria-hidden="true">
                  {DIFFICULTIES.map((b, n) => (
                    <span
                      key={b}
                      className={`${t.difficultyBar} ${n <= level ? t.difficultyBarOn : ""}`}
                    />
                  ))}
                </span>
                {strings.difficulty.names[d]}
              </>
            )}
          />
        </div>
      )}

      {minigame.usesDirection && (
        // On means reversed: target → base. The label reads the way rounds are asked now.
        <Button
          role="switch"
          aria-checked={direction === "toBase"}
          aria-label={strings.directionSwitch}
          aria-describedby={directionId}
          className={t.directionSwitch}
          silent
          onClick={() => {
            setDirection(direction === "toTarget" ? "toBase" : "toTarget");
            playPressSound("toggle");
          }}
        >
          <span id={directionId} className={t.directionLabel}>
            <DirectionLabel from={from} to={to} />
          </span>
          <span className={t.switchTrack} aria-hidden="true">
            <span className={t.switchKnob} />
          </span>
        </Button>
      )}

      <section className={t.howTo} aria-labelledby={howToId}>
        <Heading id={howToId} className={t.howToTitle}>
          {strings.title.howTo}
        </Heading>
        <ol className={t.steps}>
          {content && <HowTo pack={content} opts={{ direction, difficulty }} />}
        </ol>
        <ul className={t.rules}>
          {rules.map((r) => (
            <li key={r}>{r}</li>
          ))}
        </ul>
      </section>
    </div>
  );
}
