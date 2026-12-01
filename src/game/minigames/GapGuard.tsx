"use client";

import { HowToStep, StageProgressVisual } from "@/components/HowToParts";
import t from "@/components/title.module.css";
import { drawOrder, shuffle } from "@/lib/random";
import { askableGaps } from "@/packs";
import type { GapPrompt, LanguagePack } from "@/packs/types";
import { strings } from "@/i18n/strings";
import type { Minigame, Round, RoundDraw, ShowcaseProps } from "../types";
import { ChoiceControls } from "./ChoiceControls";
import { buildGapRound, gapPool } from "./gapGuardRounds";

/** A solo round shuffles its options; the preview and how-to keep the pack's order. */
const buildRound = (pack: LanguagePack, gap: GapPrompt, shuffleOptions: boolean): Round =>
  buildGapRound(pack, gap, shuffleOptions ? shuffle(gap.options) : gap.options);

/** The askable gap sentences for each item they test. */
function gapsByItem(pack: LanguagePack): Map<string, GapPrompt[]> {
  const byItem = new Map<string, GapPrompt[]>();
  for (const gap of askableGaps(pack)) byItem.set(gap.tests, [...(byItem.get(gap.tests) ?? []), gap]);
  return byItem;
}

function GapGuardPreview({ pack }: ShowcaseProps) {
  const round = buildRound(pack, askableGaps(pack)[0], false);
  const { lang, dir } = round.prompt;
  return (
    <span className={t.preview}>
      <span className={`${t.pvPrompt} ${t.pvSentence}`} lang={lang} dir={dir} style={{ wordBreak: round.prompt.wordBreak ?? "normal" }}>
        {round.gap?.before}
        <span className={t.pvBlank}>{round.reveal.text}</span>
        {round.gap?.after}
      </span>
      <span className={t.pvChips}>
        {(round.options ?? []).map((o) => (
          <span key={o} lang={lang} dir={dir} className={`${t.pvChip} ${o === round.reveal.text ? t.pvChipOn : ""}`}>
            {o}
          </span>
        ))}
      </span>
    </span>
  );
}

function GapGuardHowTo({ pack }: ShowcaseProps) {
  const round = buildRound(pack, askableGaps(pack)[0], false);
  const { lang, dir } = round.prompt;
  const steps = strings.minigameInfo["gap-guard"].steps;
  return (
    <>
      <HowToStep
        n={1}
        text={steps[0]}
        visual={
          <span className={`${t.stepPrompt} ${t.stepSentence}`} lang={lang} dir={dir}>
            {round.gap?.before}
            <span className={t.stepBlank}>{"\u00A0"}</span>
            {round.gap?.after}
          </span>
        }
      />
      <HowToStep
        n={2}
        text={steps[1]}
        visual={(round.options ?? []).map((o) => (
          <span key={o} lang={lang} dir={dir} className={`${t.stepChip} ${o === round.reveal.text ? t.stepChipOn : ""}`}>
            {o}
          </span>
        ))}
      />
      <HowToStep n={3} text={steps[2]} visual={<StageProgressVisual />} />
    </>
  );
}

export const gapGuard: Minigame = {
  id: "gap-guard",
  usesDirection: false,
  usesDifficulty: true,
  hasContent: (pack) => askableGaps(pack).length > 0,
  sampleRound: (pack) => buildRound(pack, askableGaps(pack)[0], false),
  /** Deals the gaps whose tested item is within the difficulty, in a shuffled draw order. */
  startDraw: (pack, opts): RoundDraw => {
    const draw = drawOrder(gapPool(pack, opts.difficulty));
    return {
      next: () => buildRound(pack, draw.next(), true),
      workIn: (missedItemIds) => {
        const missed = new Set(missedItemIds);
        draw.workIn((gap) => missed.has(gap.tests));
      },
    };
  },
  practiceItems: (pack, missedItemIds) => {
    const byItem = gapsByItem(pack);
    return missedItemIds.filter((id) => byItem.has(id));
  },
  /** Deals the missed items in a shuffled draw order, each as one of its gap sentences. */
  startPracticeDraw: (pack, _opts, itemIds): RoundDraw => {
    const byItem = gapsByItem(pack);
    const draw = drawOrder(itemIds.filter((id) => byItem.has(id)));
    return {
      next: () => {
        const gaps = byItem.get(draw.next()) as GapPrompt[];
        return buildRound(pack, gaps[Math.floor(Math.random() * gaps.length)], true);
      },
      workIn: () => {},
    };
  },
  Controls: ChoiceControls,
  Preview: GapGuardPreview,
  HowTo: GapGuardHowTo,
};
