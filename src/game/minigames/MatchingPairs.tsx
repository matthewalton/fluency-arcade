"use client";

import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import styles from "@/components/game.module.css";
import { HowToStep, PreviewFuse, StageProgressVisual } from "@/components/HowToParts";
import { wordBreakStyle } from "@/components/LangSpan";
import t from "@/components/title.module.css";
import { Button } from "@/components/ui/Button";
import { strings } from "@/i18n/strings";
import { askableWords } from "@/packs";
import { MATCH } from "@/config/game";
import type { ControlsProps, MatchBoard, MatchPair, Minigame, Round, RoundDraw, ShowcaseProps } from "../types";
import { boardRound, matchPool, pickRound, sampleBoard, startMatchDraw } from "./matchingPairsRounds";
import { practiceWords } from "./wordStrikeRounds";

type Side = MatchBoard["tiles"][number]["side"];
type Mark = "right" | "wrong" | "reveal";

const MARK_CLASS: Record<Mark, string> = {
  right: styles.matchRight,
  wrong: styles.matchWrong,
  reveal: styles.matchReveal,
};

const tileId = (itemId: string, side: Side) => `${itemId}:${side}`;

/**
 * How the round's outcome colours a tile: the pairing made, and the right pair when it was missed.
 * A pairing is logged for the word tile's item, whichever tile was tapped first; a fuse that runs out
 * is logged for the board's lead pair.
 */
function markOf(round: Round, pair: MatchPair, side: Side, given: string | undefined, outcomeReason: string | undefined): Mark | undefined {
  if (!outcomeReason) return undefined;
  const asked = round.itemId === pair.itemId;
  if (outcomeReason === "correct") return asked ? "right" : undefined;
  if (outcomeReason === "timeout") return asked ? "reveal" : undefined;
  // Wrong: the word started from and the meaning picked are wrong, the right meaning shows.
  if (asked) return side === "word" ? "wrong" : "reveal";
  return side === "meaning" && pair.meaning.text === given ? "wrong" : undefined;
}

function MatchingPairsControls({ round, phase, outcome, onSubmit, onStart }: ControlsProps) {
  const startRef = useRef<HTMLButtonElement>(null);
  const tileRefs = useRef(new Map<string, HTMLButtonElement>());
  // The tile picked first, kept only while its round is on: a new round is a new object.
  const [picked, setPicked] = useState<{ round: Round; id: string; itemId: string; side: Side } | null>(null);
  const selected = picked?.round === round ? picked : null;
  const live = phase === "playing";
  // Before the first round the tiles stay blank so they don't give the board away.
  const waiting = phase === "idle" || phase === "countdown";
  const board = round.board;

  useEffect(() => {
    if (phase === "gameOver") startRef.current?.focus();
  }, [phase]);

  // Tiles stay focusable (aria-disabled) between rounds, so focus isn't dropped to the page; picks are guarded instead.
  // A new round while playing: if focus has left the grid, it goes back to the first tile on the board.
  const gridRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const grid = gridRef.current;
    if (phase !== "playing" || !grid || grid.contains(document.activeElement)) return;
    grid.querySelector<HTMLButtonElement>("button")?.focus({ preventScroll: true });
  }, [phase, round]);

  if (!board) return null;
  const pairOf = (itemId: string) => board.pairs.find((p) => p.itemId === itemId);

  const pick = (itemId: string, side: Side) => {
    if (!live) return;
    const id = tileId(itemId, side);
    if (!selected || selected.side === side) {
      setPicked(selected?.id === id ? null : { round, id, itemId, side });
      return;
    }
    const [wordItem, meaningItem] = side === "word" ? [itemId, selected.itemId] : [selected.itemId, itemId];
    const meaning = pairOf(meaningItem)?.meaning;
    setPicked(null);
    if (meaning) onSubmit(meaning.text, wordItem);
  };

  // Arrow keys move between the tiles still on the board, by the grid as laid out.
  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    const keys = ["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown"];
    if (!keys.includes(e.key)) return;
    const tiles = board.tiles.filter((x) => !board.locked.includes(x.itemId));
    const buttons = tiles.flatMap((x) => tileRefs.current.get(tileId(x.itemId, x.side)) ?? []);
    const here = buttons.find((b) => b === document.activeElement);
    if (!here) return;
    e.preventDefault();
    // Next tile in the key's direction among those left, by position on screen.
    const step = e.key === "ArrowLeft" ? [-1, 0] : e.key === "ArrowRight" ? [1, 0] : e.key === "ArrowUp" ? [0, -1] : [0, 1];
    const best = buttons
      .filter((b) => b !== here)
      .map((b) => ({ b, dx: b.offsetLeft - here.offsetLeft, dy: b.offsetTop - here.offsetTop }))
      .filter(({ dx, dy }) => (step[0] !== 0 ? Math.sign(dx) === step[0] && Math.abs(dy) < Math.abs(dx) : Math.sign(dy) === step[1]))
      .sort((a, c) => Math.hypot(a.dx, a.dy) - Math.hypot(c.dx, c.dy))[0];
    best?.b.focus();
  };

  return (
    <div className={styles.choiceArea}>
      {/* At game over the grid gives way to START, so the review list has the room. */}
      {phase !== "gameOver" && (
        <div ref={gridRef} className={styles.matchGrid} role="group" aria-label={strings.matchBoardLabel} onKeyDown={onKeyDown}>
          {board.tiles.map(({ itemId, side }) => {
            const id = tileId(itemId, side);
            if (board.locked.includes(itemId)) {
              return <span key={id} className={styles.matchGap} aria-hidden="true" />;
            }
            const pair = pairOf(itemId);
            if (!pair) return null;
            const text = side === "word" ? pair.word : pair.meaning;
            const mark = markOf(round, pair, side, outcome?.given, outcome?.reason);
            return (
              <Button
                key={id}
                silent
                ref={(el) => {
                  if (el) tileRefs.current.set(id, el);
                  else tileRefs.current.delete(id);
                }}
                className={`${styles.matchTile} ${side === "word" ? styles.matchWord : styles.matchMeaning} ${
                  selected?.id === id ? styles.matchSelected : ""
                } ${mark ? MARK_CLASS[mark] : ""}`}
                lang={text.lang}
                dir={text.dir}
                style={wordBreakStyle(text)}
                aria-pressed={live ? selected?.id === id : undefined}
                aria-disabled={!live || undefined}
                onClick={() => pick(itemId, side)}
              >
                {waiting ? " " : text.text}
              </Button>
            );
          })}
        </div>
      )}
      {phase === "gameOver" && (
        <Button ref={startRef} variant="primary" className={styles.goldButton} onClick={onStart}>
          {strings.start}
        </Button>
      )}
    </div>
  );
}

/** The board on the ready screen and in the card previews: the pack's first words, in order. */
function sampleOf(pack: ShowcaseProps["pack"], opts: ShowcaseProps["opts"]): MatchBoard {
  return sampleBoard(pack, opts, matchPool(pack, opts));
}

function MatchingPairsPreview({ pack, opts }: ShowcaseProps) {
  const { pairs } = sampleOf(pack, opts);
  const shown = pairs.slice(0, 3);
  return (
    <span className={t.preview}>
      <span className={t.pvMatch}>
        {shown.map((p) => (
          <span key={`${p.itemId}-w`} lang={p.word.lang} dir={p.word.dir} style={wordBreakStyle(p.word)} className={`${t.pvTile} ${t.pvTileWord}`}>
            {p.word.text}
          </span>
        ))}
        {shown.map((p, i) => (
          <span key={`${p.itemId}-m`} lang={p.meaning.lang} dir={p.meaning.dir} style={wordBreakStyle(p.meaning)} className={`${t.pvTile} ${i === 0 ? t.pvTileOn : ""}`}>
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
          <span lang={a.word.lang} dir={a.word.dir} style={wordBreakStyle(a.word)} className={`${t.stepChip} ${t.stepChipWord}`}>
            {a.word.text}
          </span>
        }
      />
      <HowToStep
        n={2}
        text={steps[1]}
        visual={[a, b].map((p) => (
          <span key={p.itemId} lang={p.meaning.lang} dir={p.meaning.dir} style={wordBreakStyle(p.meaning)} className={`${t.stepChip} ${p === a ? t.stepChipOn : ""}`}>
            {p.meaning.text}
          </span>
        ))}
      />
      <HowToStep n={3} text={steps[2]} visual={<StageProgressVisual />} />
    </>
  );
}

export const matchingPairs: Minigame = {
  id: "matching-pairs",
  usesDirection: true,
  usesDifficulty: true,
  hasContent: (pack) => askableWords(pack).length >= MATCH.pairsPerBoard,
  sampleRound: (pack, opts) => boardRound(pack, opts, sampleOf(pack, opts)),
  startDraw: (pack, opts): RoundDraw => startMatchDraw(pack, opts, matchPool(pack, opts)),
  practiceItems: (pack, missedItemIds) => practiceWords(pack, missedItemIds).map((w) => w.id),
  /** Boards of the missed words only; a board is smaller when fewer than six were missed. */
  startPracticeDraw: (pack, opts, itemIds): RoundDraw => startMatchDraw(pack, opts, practiceWords(pack, itemIds)),
  pickRound,
  Controls: MatchingPairsControls,
  Preview: MatchingPairsPreview,
  HowTo: MatchingPairsHowTo,
};
