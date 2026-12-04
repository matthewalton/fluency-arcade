"use client";

import { useId } from "react";

import { RULES } from "@/config/game";
import type { SoloSettings } from "@/features/single-player/soloSettings";
import { type AnyMinigame, isRoundMinigame } from "@/game/types";
import { fill } from "@/i18n/fill";
import { useStrings } from "@/i18n/StringsProvider";
import type { LanguagePack, PackShell } from "@/packs/types";

import {
  DifficultySwitch,
  DirectionSwitch,
} from "../settings/SettingsSwitches";

import t from "../../components/title.module.css";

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
  minigame: AnyMinigame;
  settings: SoloSettings;
  place: "side" | "dialog";
}) {
  const strings = useStrings();

  const { difficulty, direction, setDifficulty, setDirection } = settings;
  const howToId = useId();
  const info = strings.minigameInfo[minigame.id];
  // Combos and stages are a duel's; a minigame with its own screen has neither.
  const shared = isRoundMinigame(minigame) ? strings.sharedRules : [];
  const rules = [
    ...shared.map((r) =>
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
          <DifficultySwitch value={difficulty} onChange={setDifficulty} />
        </div>
      )}

      {minigame.usesDirection && (
        <DirectionSwitch
          pack={pack}
          value={direction}
          onChange={setDirection}
        />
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
