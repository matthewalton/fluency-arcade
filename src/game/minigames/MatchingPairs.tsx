"use client";

import { type KeyboardEvent, useEffect, useRef, useState } from "react";

import { HowToStep, PreviewFuse } from "@/components/HowToParts";
import { wordBreakStyle } from "@/components/LangSpan";
import { Button } from "@/components/ui/Button";
import { strings } from "@/i18n/strings";

import {
  pickRound,
  type TileSide,
  type TileState,
  tileState,
} from "../matchBoard";
import type {
  ControlsProps,
  MatchBoard,
  Minigame,
  RoundDraw,
  ShowcaseProps,
} from "../types";
import { HAS_CONTENT } from "./content";
import {
  boardRound,
  matchPool,
  sampleBoard,
  startMatchDraw,
} from "./matchingPairsRounds";
import { practiceWords } from "./wordStrikeRounds";

import styles from "@/components/game.module.css";
import t from "@/components/title.module.css";

const MARK_CLASS: Partial<Record<TileState, string>> = {
  right: styles.matchRight,
  wrong: styles.matchWrong,
  dead: styles.matchDead,
};

const tileId = (itemId: string, side: TileSide) => `${itemId}:${side}`;

function MatchingPairsControls({
  round,
  animating = [],
  phase,
  outcome,
  onSubmit,
}: ControlsProps) {
  const tileRefs = useRef(new Map<string, HTMLButtonElement>());
  const board = round.board;
  // The tile picked first, kept while its board is on: a new board has new tiles.
  const [picked, setPicked] = useState<{
    tiles: MatchBoard["tiles"];
    id: string;
    itemId: string;
    side: TileSide;
  } | null>(null);
  const selected = picked && picked.tiles === board?.tiles ? picked : null;
  const live = phase === "playing";
  // The ready screen and countdown show no tiles, so they don't give the board away.
  const waiting = phase === "idle" || phase === "countdown";

  // Tiles stay focusable (aria-disabled) between rounds, so focus isn't dropped to the page; picks are guarded instead.
  // A new board while playing: if focus has left the grid, it goes back to the first tile on the board.
  const gridRef = useRef<HTMLDivElement>(null);
  const focusFirst = () =>
    gridRef.current
      ?.querySelector<HTMLButtonElement>("button:not([aria-disabled])")
      ?.focus({ preventScroll: true });
  const tiles = board?.tiles;

  useEffect(() => {
    if (
      phase === "playing" &&
      !gridRef.current?.contains(document.activeElement)
    ) {
      focusFirst();
    }
  }, [phase, tiles]);
  // A right pair leaving can take the focused tile with it; focus elsewhere is left alone.
  useEffect(() => {
    if (phase === "playing" && document.activeElement === document.body) {
      focusFirst();
    }
  }, [phase, animating]);

  if (!board || waiting) {
    return null;
  }

  const pairOf = (itemId: string) =>
    board.pairs.find((p) => p.itemId === itemId);

  const stateOf = (itemId: string, side: TileSide) =>
    tileState(board, animating, outcome?.reason === "timeout", itemId, side);

  const pick = (itemId: string, side: TileSide) => {
    if (!live || stateOf(itemId, side) !== "free") {
      return;
    }

    const id = tileId(itemId, side);

    if (!selected || selected.side === side) {
      setPicked(
        selected?.id === id ? null : { tiles: board.tiles, id, itemId, side },
      );

      return;
    }

    const [wordItem, meaningItem] =
      side === "word" ? [itemId, selected.itemId] : [selected.itemId, itemId];
    const meaning = pairOf(meaningItem)?.meaning;

    setPicked(null);

    if (meaning) {
      onSubmit(meaning.text, wordItem);
    }
  };

  // Arrow keys move between the tiles still on the board, by the grid as laid out.
  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    const keys = ["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown"];

    if (!keys.includes(e.key)) {
      return;
    }

    const buttons = board.tiles.flatMap(
      (x) => tileRefs.current.get(tileId(x.itemId, x.side)) ?? [],
    );
    const here = buttons.find((b) => b === document.activeElement);

    if (!here) {
      return;
    }

    e.preventDefault();
    // Next tile in the key's direction among those left, by position on screen.
    const step =
      e.key === "ArrowLeft"
        ? [-1, 0]
        : e.key === "ArrowRight"
          ? [1, 0]
          : e.key === "ArrowUp"
            ? [0, -1]
            : [0, 1];
    const best = buttons
      .filter((b) => b !== here)
      .map((b) => ({
        b,
        dx: b.offsetLeft - here.offsetLeft,
        dy: b.offsetTop - here.offsetTop,
      }))
      .filter(({ dx, dy }) =>
        step[0] !== 0
          ? Math.sign(dx) === step[0] && Math.abs(dy) < Math.abs(dx)
          : Math.sign(dy) === step[1],
      )
      .sort((a, c) => Math.hypot(a.dx, a.dy) - Math.hypot(c.dx, c.dy))
      .at(0);

    best?.b.focus();
  };

  return (
    // eslint-disable-next-line jsx-a11y/no-noninteractive-element-interactions -- arrow keys move focus between the tile buttons inside; the group itself is never focused.
    <div
      ref={gridRef}
      className={styles.matchGrid}
      role="group"
      aria-label={strings.matchBoardLabel}
      onKeyDown={onKeyDown}
    >
      {board.tiles.map(({ itemId, side }) => {
        const id = tileId(itemId, side);
        const state = stateOf(itemId, side);

        if (state === "gone") {
          return (
            <span key={id} className={styles.matchGap} aria-hidden="true" />
          );
        }

        const pair = pairOf(itemId);

        if (!pair) {
          return null;
        }

        const text = side === "word" ? pair.word : pair.meaning;
        const pickable = live && state === "free";

        return (
          <Button
            key={id}
            silent
            ref={(el) => {
              if (el) {
                tileRefs.current.set(id, el);
              } else {
                tileRefs.current.delete(id);
              }
            }}
            className={`${styles.matchTile} ${selected?.id === id ? styles.matchSelected : ""} ${MARK_CLASS[state] ?? ""}`}
            lang={text.lang}
            dir={text.dir}
            style={wordBreakStyle(text)}
            aria-pressed={pickable ? selected?.id === id : undefined}
            aria-disabled={!pickable || undefined}
            onClick={() => pick(itemId, side)}
          >
            {text.text}
          </Button>
        );
      })}
    </div>
  );
}

/** The board on the ready screen and in the card previews: the pack's first words, in order. */
function sampleOf(
  pack: ShowcaseProps["pack"],
  opts: ShowcaseProps["opts"],
): MatchBoard {
  return sampleBoard(pack, opts, matchPool(pack, opts));
}

function MatchingPairsPreview({ pack, opts }: ShowcaseProps) {
  const { pairs } = sampleOf(pack, opts);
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

function MatchingPairsHowTo({ pack, opts }: ShowcaseProps) {
  const [a, b] = sampleOf(pack, opts).pairs;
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

export const matchingPairs: Minigame = {
  id: "matching-pairs",
  usesDirection: true,
  usesDifficulty: true,
  hasContent: HAS_CONTENT["matching-pairs"],
  sampleRound: (pack, opts) => boardRound(pack, opts, sampleOf(pack, opts)),
  startDraw: (pack, opts): RoundDraw =>
    startMatchDraw(pack, opts, matchPool(pack, opts)),
  practiceItems: (pack, missedItemIds) =>
    practiceWords(pack, missedItemIds).map((w) => w.id),
  /** Boards of the missed words only; a board is smaller when fewer than six were missed. */
  startPracticeDraw: (pack, opts, itemIds): RoundDraw =>
    startMatchDraw(pack, opts, practiceWords(pack, itemIds)),
  pickRound,
  Controls: MatchingPairsControls,
  Preview: MatchingPairsPreview,
  HowTo: MatchingPairsHowTo,
};
