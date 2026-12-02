"use client";

import { useEffect, useRef, useState } from "react";
import styles from "@/components/game.module.css";
import { HowToStep, StageProgressVisual } from "@/components/HowToParts";
import { wordBreakStyle } from "@/components/LangSpan";
import t from "@/components/title.module.css";
import { Button } from "@/components/ui/Button";
import { strings } from "@/i18n/strings";
import type { ControlsProps, Minigame, Round, ShowcaseProps } from "../types";
import {
  buildableGaps,
  builtSentence,
  buildSentenceRound,
  sentencesByItem,
  startSentenceDraw,
  startSentencePracticeDraw,
} from "./sentenceBuildingRounds";

const NO_TILES: string[] = [];

/** The pack's shortest buildable sentence, so the preview and how-to tiles fit their small boxes. */
const sampleOf = (pack: ShowcaseProps["pack"]) =>
  buildSentenceRound(
    pack,
    buildableGaps(pack).reduce((a, b) => (b.sentence.length < a.sentence.length ? b : a)),
    false,
  );

/**
 * The tiles to tap and the row they are built in. The tiles stay in place as
 * gaps once placed, so the layout holds still and focus can move on to the
 * next tile.
 */
function SentenceControls({ round, phase, outcome, onSubmit, onStart }: ControlsProps) {
  const startRef = useRef<HTMLButtonElement>(null);
  const checkRef = useRef<HTMLButtonElement>(null);
  const areaRef = useRef<HTMLDivElement>(null);
  const tileRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const focusAfter = useRef<number | null>(null);
  const tiles = round.options ?? NO_TILES;
  const live = phase === "playing";
  // Before the first round the tiles stay blank so they don't give the sample away.
  const waiting = phase === "idle" || phase === "countdown";
  // Tile indices in the order the player placed them. A new round starts empty, and so does
  // the countdown of a new duel, which still holds the last duel's final round.
  const [built, setBuilt] = useState<{ round: Round; placed: number[] }>({ round, placed: [] });
  if (built.round !== round || (waiting && built.placed.length > 0)) setBuilt({ round, placed: [] });
  const { placed } = built;
  const complete = placed.length === tiles.length;
  const mark = outcome ? (outcome.reason === "correct" ? styles.builtRight : styles.builtWrong) : "";

  const place = (i: number) => {
    if (!live || placed.includes(i)) return;
    // Focus moves to the next unplaced tile, or on to CHECK once all are placed.
    const next = tiles.findIndex((_, j) => j !== i && !placed.includes(j) && j > i);
    focusAfter.current = next >= 0 ? next : tiles.findIndex((_, j) => j !== i && !placed.includes(j));
    setBuilt({ round, placed: [...placed, i] });
  };
  const takeBack = (i: number) => {
    if (!live) return;
    focusAfter.current = i;
    setBuilt({ round, placed: placed.filter((p) => p !== i) });
  };
  const check = () => {
    if (live && complete) onSubmit(builtSentence(tiles, placed));
  };

  useEffect(() => {
    if (focusAfter.current === null) return;
    const target = focusAfter.current;
    focusAfter.current = null;
    (target >= 0 ? tileRefs.current[target] : checkRef.current)?.focus();
  }, [built]);

  // Tiles stay focusable (aria-disabled) between rounds, so focus isn't dropped to the page; clicks are guarded instead.
  // A new round while playing: if focus has left the tiles (or is on CHECK, which waits for a full row), it goes to the first tile.
  useEffect(() => {
    const area = areaRef.current;
    if (phase !== "playing" || !area || (area.contains(document.activeElement) && document.activeElement !== checkRef.current)) return;
    tileRefs.current.find((el) => el?.isConnected)?.focus({ preventScroll: true });
  }, [phase, round]);

  useEffect(() => {
    if (phase === "gameOver") startRef.current?.focus();
  }, [phase]);

  // Enter checks and Backspace takes the last tile back; on a tile or button, Enter and Space are its own.
  useEffect(() => {
    if (!live) return;
    const onKey = (e: globalThis.KeyboardEvent) => {
      if (e.key === "Backspace" && !e.repeat && built.placed.length > 0) {
        e.preventDefault();
        focusAfter.current = built.placed[built.placed.length - 1];
        setBuilt({ round, placed: built.placed.slice(0, -1) });
      } else if (e.key === "Enter" && !e.repeat && !(e.target instanceof HTMLElement && e.target.closest("button"))) {
        e.preventDefault();
        if (built.placed.length === tiles.length) onSubmit(builtSentence(tiles, built.placed));
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [live, round, built, tiles, onSubmit]);

  // Game over: only START (play again). The last sentence built would sit under the review list.
  if (phase === "gameOver") {
    return (
      <div className={styles.buildArea}>
        <Button ref={startRef} variant="primary" className={styles.goldButton} onClick={onStart}>
          {strings.start}
        </Button>
      </div>
    );
  }

  const { code, dir } = round.answerLang;
  return (
    <div ref={areaRef} className={styles.buildArea}>
      <div
        className={`${styles.builtRow} ${mark}`}
        role="group"
        aria-label={strings.sentence.answerRow}
        lang={code}
        dir={dir}
        style={wordBreakStyle(round.reveal)}
      >
        {placed.map((i) => (
          <Button key={i} silent className={styles.tile} aria-disabled={!live} onClick={() => takeBack(i)}>
            {tiles[i]}
          </Button>
        ))}
      </div>
      <div className={styles.tileRow} role="group" aria-label={strings.sentence.tileRow} lang={code} dir={dir}>
        {tiles.map((tile, i) =>
          placed.includes(i) ? (
            <span key={i} className={styles.tileGap} aria-hidden="true" />
          ) : (
            <Button
              key={i}
              ref={(el) => {
                tileRefs.current[i] = el;
              }}
              silent
              className={styles.tile}
              aria-disabled={!live}
              onClick={() => place(i)}
            >
              {waiting ? " " : tile}
            </Button>
          ),
        )}
      </div>
      <Button ref={checkRef} variant="primary" className={styles.goldButton} aria-disabled={!live || !complete} onClick={check}>
        {strings.sentence.check}
      </Button>
    </div>
  );
}

function SentenceBuildingPreview({ pack }: ShowcaseProps) {
  const round = sampleOf(pack);
  const { prompt } = round;
  const tiles = round.options ?? NO_TILES;
  const { code, dir } = round.answerLang;
  return (
    <span className={t.preview}>
      <span className={`${t.pvPrompt} ${t.pvSentence}`} lang={prompt.lang} dir={prompt.dir} style={wordBreakStyle(prompt)}>
        {prompt.text}
      </span>
      <span className={t.pvTiles} lang={code} dir={dir}>
        {tiles.map((tile, i) => (
          <span key={i} className={`${t.pvChip} ${i === 0 ? t.pvChipOn : ""}`}>
            {tile}
          </span>
        ))}
      </span>
    </span>
  );
}

function SentenceBuildingHowTo({ pack }: ShowcaseProps) {
  const round = sampleOf(pack);
  const { prompt } = round;
  const tiles = round.options ?? NO_TILES;
  const { code, dir } = round.answerLang;
  const steps = strings.minigameInfo["sentence-building"].steps;
  return (
    <>
      <HowToStep
        n={1}
        text={steps[0]}
        visual={
          <span className={`${t.stepPrompt} ${t.stepSentence}`} lang={prompt.lang} dir={prompt.dir}>
            {prompt.text}
          </span>
        }
      />
      <HowToStep
        n={2}
        text={steps[1]}
        visual={
          <span className={t.stepTiles} lang={code} dir={dir}>
            {tiles.map((tile, i) => (
              <span key={i} className={`${t.stepChip} ${i === 0 ? t.stepChipOn : ""}`}>
                {tile}
              </span>
            ))}
          </span>
        }
      />
      <HowToStep n={3} text={steps[2]} visual={<StageProgressVisual />} />
    </>
  );
}

export const sentenceBuilding: Minigame = {
  id: "sentence-building",
  usesDirection: false,
  usesDifficulty: true,
  // Only gap sentences of 3 to 8 words are used.
  hasContent: (pack) => buildableGaps(pack).length > 0,
  sampleRound: (pack) => sampleOf(pack),
  startDraw: startSentenceDraw,
  practiceItems: (pack, missedItemIds) => {
    const byItem = sentencesByItem(pack);
    return missedItemIds.filter((id) => byItem.has(id));
  },
  startPracticeDraw: (pack, _opts, itemIds) => startSentencePracticeDraw(pack, itemIds),
  Controls: SentenceControls,
  Preview: SentenceBuildingPreview,
  HowTo: SentenceBuildingHowTo,
};
