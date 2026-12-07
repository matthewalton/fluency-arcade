import {
  type TileSide,
  type TileState,
  tileState,
} from "@fluency-arcade/core/game/matchBoard";
import {
  type PickedTile,
  pickTile,
  tileId,
} from "@fluency-arcade/core/game/minigames/shared/pickTile";
import type {
  LangText as LangTextValue,
  MatchBoard,
} from "@fluency-arcade/core/game/types";
import { useState } from "react";
import { Pressable, StyleSheet, View, type ViewStyle } from "react-native";
import { useTranslations } from "use-intl";

import { LangText } from "@/components/LangText";
import { FeedbackBand } from "@/features/duel/FeedbackBand";
import { FuseBar } from "@/features/duel/FuseBar";
import type { PlayAreaProps } from "@/game/controlsProps";
import { BORDER, colors, pixelShadow } from "@/theme/theme";

/** Tiles to a row: a full board is four rows of three. */
const COLUMNS = 3;

/**
 * Matching pairs' board: one fuse over the tiles, paired by two taps in either
 * order. A pair's result shows on its tiles; the band only when the board ends.
 */
export function MatchPlayArea({
  state,
  pack,
  fuseLit,
  onSubmit,
}: PlayAreaProps) {
  const t = useTranslations();
  const { round, phase, outcome, animating } = state;
  const board = round.board;
  // The tile picked first, kept while its board is on: a new board has new tiles.
  const [picked, setPicked] = useState<
    (PickedTile & { tiles: MatchBoard["tiles"] }) | null
  >(null);

  if (!board) {
    return null;
  }

  const selected = picked?.tiles === board.tiles ? picked : null;
  const selectedId = selected && tileId(selected.itemId, selected.side);
  const pairOf = (itemId: string) =>
    board.pairs.find((p) => p.itemId === itemId);
  const stateOf = (itemId: string, side: TileSide) =>
    tileState(board, animating, outcome?.reason === "timeout", itemId, side);

  const pick = (itemId: string, side: TileSide) => {
    const result = pickTile(selected, itemId, side);

    if (result.kind === "pick") {
      setPicked(result.picked && { ...result.picked, tiles: board.tiles });

      return;
    }

    const meaning = pairOf(result.meaningItem)?.meaning;

    setPicked(null);

    if (meaning) {
      onSubmit(meaning.text, result.wordItem);
    }
  };

  const rows = Array.from(
    { length: Math.ceil(board.tiles.length / COLUMNS) },
    (_, row) => board.tiles.slice(row * COLUMNS, (row + 1) * COLUMNS),
  );

  return (
    <View style={styles.area}>
      <FuseBar lit={fuseLit} />
      <View accessibilityLabel={t("matchBoardLabel")} style={styles.grid}>
        {/* Index keys: a board's rows are fixed while it is shown. */}
        {rows.map((tiles, row) => (
          <View key={row} style={styles.row}>
            {tiles.map(({ itemId, side }) => {
              const tile = stateOf(itemId, side);
              const text = pairOf(itemId)?.[side];
              const id = tileId(itemId, side);

              return tile === "gone" || !text ? (
                <View key={id} style={[styles.tile, styles.gone]} />
              ) : (
                <MatchTile
                  key={id}
                  text={text}
                  state={tile}
                  selected={selectedId === id}
                  pickable={phase === "playing" && tile === "free"}
                  onPick={() => pick(itemId, side)}
                />
              );
            })}
          </View>
        ))}
      </View>
      <FeedbackBand state={state} pack={pack} />
    </View>
  );
}

const MARK: Partial<Record<TileState, ViewStyle>> = {
  right: { backgroundColor: colors.player },
  wrong: { backgroundColor: colors.rival },
  // The fuse ran out: what is left of the board goes grey.
  dead: {
    backgroundColor: colors.strip,
    borderColor: colors.line,
    boxShadow: undefined,
  },
};

/** One tile on the board: a pair's word or its meaning. Every tile is the same white; the player tells them apart. */
function MatchTile({
  text,
  state,
  selected,
  pickable,
  onPick,
}: {
  text: LangTextValue;
  state: TileState;
  selected: boolean;
  pickable: boolean;
  onPick: () => void;
}) {
  // One line for a lone word, so a long one shrinks to fit rather than breaking in two.
  const lines = (text.text.includes(" ") ? 2 : 1) + (text.reading ? 1 : 0);

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected, disabled: !pickable }}
      disabled={!pickable}
      onPress={onPick}
      style={[styles.tile, selected && styles.selected, MARK[state]]}
    >
      <LangText
        t={text}
        numberOfLines={lines}
        adjustsFontSizeToFit
        minimumFontScale={0.6}
        style={[styles.text, state === "dead" && styles.deadText]}
      />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  area: {
    flex: 1,
    alignItems: "center",
    gap: 10,
    paddingHorizontal: 12,
    paddingBottom: 12,
    overflow: "hidden",
  },
  grid: { flex: 1, alignSelf: "stretch", gap: 10 },
  row: { flex: 1, flexDirection: "row", gap: 10 },
  tile: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    minHeight: 44,
    paddingHorizontal: 6,
    backgroundColor: colors.board,
    borderWidth: BORDER,
    borderColor: colors.ink,
    boxShadow: pixelShadow(4, colors.ink),
  },
  selected: {
    backgroundColor: colors.accent,
    boxShadow: pixelShadow(6, colors.ink),
    transform: [{ translateX: -2 }, { translateY: -2 }],
  },
  // A pair that has left the board keeps its tiles' room.
  gone: {
    backgroundColor: "transparent",
    borderColor: colors.strip,
    boxShadow: undefined,
  },
  text: {
    fontSize: 20,
    lineHeight: 24,
    color: colors.ink,
    textAlign: "center",
  },
  deadText: { color: colors.muted },
});
