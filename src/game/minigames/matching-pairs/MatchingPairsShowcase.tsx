import { HowToStep, PreviewFuse } from "@/components/HowToParts";
import { wordBreakStyle } from "@/components/LangSpan";
import { useStrings } from "@/i18n/StringsProvider";

import type { MatchBoard, ShowcaseProps } from "../../types";
import { matchPool, sampleBoard } from "./matchingPairsRounds";

import t from "@/components/title.module.css";

/** The board on the ready screen and in the card previews: the pack's first words, in order. */
export function sampleMatchBoard(
  pack: ShowcaseProps["pack"],
  opts: ShowcaseProps["opts"],
): MatchBoard {
  return sampleBoard(pack, matchPool(pack, opts));
}

export function MatchingPairsPreview({ pack, opts }: ShowcaseProps) {
  const { pairs } = sampleMatchBoard(pack, opts);
  const shown = pairs.slice(0, 3);

  return (
    <span className={t.preview}>
      <span className={t.pvMatch}>
        {shown.map((p) => (
          <span
            key={`${p.itemId}-w`}
            lang={p.word.lang}
            dir={p.word.dir}
            style={wordBreakStyle(p.word)}
            className={t.pvTile}
          >
            {p.word.text}
          </span>
        ))}
        {shown.map((p, i) => (
          <span
            key={`${p.itemId}-m`}
            lang={p.meaning.lang}
            dir={p.meaning.dir}
            style={wordBreakStyle(p.meaning)}
            className={`${t.pvTile} ${i === 0 ? t.pvTileOn : ""}`}
          >
            {p.meaning.text}
          </span>
        ))}
      </span>
      <PreviewFuse lit={9} />
    </span>
  );
}

export function MatchingPairsHowTo({ pack, opts }: ShowcaseProps) {
  const strings = useStrings();

  const [a, b] = sampleMatchBoard(pack, opts).pairs;
  const steps = strings.minigameInfo["matching-pairs"].steps;

  return (
    <>
      <HowToStep
        n={1}
        text={steps[0]}
        visual={
          <span
            lang={a.word.lang}
            dir={a.word.dir}
            style={wordBreakStyle(a.word)}
            className={t.stepChip}
          >
            {a.word.text}
          </span>
        }
      />
      <HowToStep
        n={2}
        text={steps[1]}
        visual={[a, b].map((p) => (
          <span
            key={p.itemId}
            lang={p.meaning.lang}
            dir={p.meaning.dir}
            style={wordBreakStyle(p.meaning)}
            className={`${t.stepChip} ${p === a ? t.stepChipOn : ""}`}
          >
            {p.meaning.text}
          </span>
        ))}
      />
      <HowToStep n={3} text={steps[2]} visual={<PreviewFuse lit={9} />} />
    </>
  );
}
