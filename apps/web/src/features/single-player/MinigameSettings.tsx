"use client";

import { RULES } from "@fluency-arcade/core/config/game";
import type { LanguagePack, PackShell } from "@fluency-arcade/core/packs/types";
import { useTranslations } from "next-intl";
import { useId } from "react";

import type { SoloSettings } from "@/features/single-player/soloSettings";
import { type AnyMinigame, isRoundMinigame } from "@/game/types";

import {
  DifficultySwitch,
  DirectionSwitch,
} from "../settings/SettingsSwitches";

import tm from "../../components/title.module.css";

/** A duel's rules, under every round minigame's own, by message key. */
const SHARED_RULES = ["sharedRules.combo", "sharedRules.stages"] as const;
/** Matching pairs' share of them: a board is the stage, with no stage bar. */
const COMBO_ONLY = ["sharedRules.combo"] as const;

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
  const t = useTranslations();

  const { difficulty, direction, setDifficulty, setDirection } = settings;
  const howToId = useId();
  // Combos and stages are a duel's; a minigame with its own screen has neither.
  // Matching pairs keeps only the combo line (as `Hud` puts it, its board is
  // the stage).
  const shared = isRoundMinigame(minigame)
    ? minigame.id === "matching-pairs"
      ? COMBO_ONLY
      : SHARED_RULES
    : [];
  const rule = t(`minigameInfo.${minigame.id}.rule`);
  const rules = [
    ...shared.map((key) =>
      t(key, {
        cap: RULES.comboCap,
        hearts: RULES.startHearts,
        step: RULES.fuseStepMs / 1000,
      }),
    ),
    ...(rule ? [rule] : []),
  ];
  const HowTo = minigame.HowTo;
  const Heading = place === "side" ? "h2" : "h3";

  return (
    <div
      className={`${tm.settings} ${place === "side" ? tm.settingsSide : tm.settingsDialog}`}
    >
      {minigame.usesDifficulty && (
        <div className={tm.difficulty}>
          {place === "side" && (
            <span className={tm.difficultyLabel} aria-hidden="true">
              {t("difficulty.label").toUpperCase()}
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

      <section className={tm.howTo} aria-labelledby={howToId}>
        <Heading id={howToId} className={tm.howToTitle}>
          {t("title.howTo")}
        </Heading>
        <ol className={tm.steps}>
          {content && <HowTo pack={content} opts={{ direction, difficulty }} />}
        </ol>
        <ul className={tm.rules}>
          {rules.map((r) => (
            <li key={r}>{r}</li>
          ))}
        </ul>
      </section>
    </div>
  );
}
