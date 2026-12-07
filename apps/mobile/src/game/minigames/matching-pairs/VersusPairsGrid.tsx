import { pairGiven } from "@fluency-arcade/core/features/versus/versusPairs";
import {
  type PairTileState,
  pairTileState,
} from "@fluency-arcade/core/features/versus/versusPairsView";
import type { DuelState } from "@fluency-arcade/core/game/duel";
import {
  type PickedTile,
  pickTile,
} from "@fluency-arcade/core/game/minigames/shared/pickTile";
import type { BoardTile } from "@fluency-arcade/core/game/types";
import { useState } from "react";
import { Pressable, StyleSheet, View, type ViewStyle } from "react-native";
import { useTranslations } from "use-intl";

import { LangText } from "@/components/LangText";
import { BORDER, colors, pixelShadow } from "@/theme/theme";

/** Two tiles to a row on a phone, so long meanings fit, as the web's shared board. */
const COLUMNS = 2;

const MARK: Partial<Record<PairTileState, ViewStyle>> = {
  waiting: {
    backgroundColor: colors.accent,
    boxShadow: pixelShadow(6, colors.ink),
    transform: [{ translateX: -2 }, { translateY: -2 }],
  },
  // A claimed pair takes a muted shade of its claimer's colour; the rival's border is dashed, so the two differ without colour too.
  mine: {
    backgroundColor: colors.playerPale,
    borderColor: colors.playerInk,
    boxShadow: undefined,
  },
  theirs: {
    backgroundColor: colors.rivalPale,
    borderColor: colors.rivalInk,
    borderStyle: "dashed",
    boxShadow: undefined,
  },
  wrong: { backgroundColor: colors.rival },
  dimmed: {
    backgroundColor: colors.strip,
    borderColor: colors.line,
    boxShadow: undefined,
  },
  dead: {
    backgroundColor: colors.strip,
    borderColor: colors.line,
    boxShadow: undefined,
  },
};

/** What the player picked and sent on this board; a new board starts afresh (the parent keys this by round). */
interface Picks {
  /** The tile picked first, by key, waiting for its other half. */
  picked: PickedTile | null;
  sent: (readonly [string, string])[];
  /** Sent pairs still waiting for the server's reply. */
  flying: (readonly [string, string])[];
}

const NO_PICKS: Picks = { picked: null, sent: [], flying: [] };

/**
 * A versus Matching pairs board, shared by both players, as the web's: the
 * same tiles in the same places. Each pair goes to the server as its own
 * answer; while it waits, every other free tile stays pickable. A claimed
 * pair takes its claimer's colour and is blocked for both, and a wrong pair
 * holds this player off the board for a moment.
 */
export function VersusPairsGrid({
  state: { round, phase },
  board: { mine, theirs, pips },
  rivalName,
  onSubmit,
}: {
  state: Pick<DuelState, "round" | "phase">;
  board: { mine: readonly string[]; theirs: readonly string[]; pips: number };
  rivalName: string;
  /** Settles once the server has replied to the pair, or the send failed. */
  onSubmit: (answer: string) => Promise<void>;
}) {
  const t = useTranslations();
  const [{ picked: pick0, sent, flying }, setPicks] = useState<Picks>(NO_PICKS);
  const lockedOut = pips > 0;
  const live = phase === "playing" && !lockedOut;
  // The board's result is in: what is left of it goes grey.
  const board = {
    mine,
    theirs,
    sent,
    flying,
    lockedOut,
    ended: phase === "resolving",
  };
  // A tile the rival claimed meanwhile is theirs now: no longer picked.
  const picked =
    pick0 && pairTileState(board, pick0.itemId) === "free" ? pick0 : null;
  const claimedBy: Partial<Record<PairTileState, string>> = {
    mine: t("versus.yourPair"),
    theirs: t("versus.rivalPair", { rival: rivalName }),
  };

  /** Sends a pair; once the server has replied its tiles show as claimed, or as wrong. */
  const send = async (pair: readonly [string, string]) => {
    setPicks((p) => ({
      picked: null,
      sent: [...p.sent, pair],
      flying: [...p.flying, pair],
    }));
    // `onSubmit` refreshes the room itself on a failed send; the pair is free to pick again after.
    await onSubmit(pairGiven(...pair));
    setPicks((p) => ({ ...p, flying: p.flying.filter((f) => f !== pair) }));
  };

  const pick = (key: string, side: PickedTile["side"]) => {
    if (!live || pairTileState(board, key) !== "free") {
      return;
    }

    const result = pickTile(picked, key, side);

    if (result.kind === "pick") {
      setPicks((p) => ({ ...p, picked: result.picked }));

      return;
    }

    void send([result.wordItem, result.meaningItem]);
  };

  const tiles = round.tiles ?? [];
  const rows = Array.from(
    { length: Math.ceil(tiles.length / COLUMNS) },
    (_, row) => tiles.slice(row * COLUMNS, (row + 1) * COLUMNS),
  );

  return (
    <View accessibilityLabel={t("matchBoardLabel")} style={styles.grid}>
      {rows.map((row) => (
        <View key={row[0]?.key} style={styles.row}>
          {row.map((tile) => (
            <PairTile
              key={tile.key}
              tile={tile}
              state={pairTileState(board, tile.key)}
              selected={picked?.itemId === tile.key}
              live={live}
              claimedBy={claimedBy[pairTileState(board, tile.key)]}
              onPick={() => pick(tile.key, tile.side)}
            />
          ))}
        </View>
      ))}
    </View>
  );
}

/** One tile of the shared board. */
function PairTile({
  tile,
  state,
  selected,
  live,
  claimedBy,
  onPick,
}: {
  tile: BoardTile;
  state: PairTileState;
  selected: boolean;
  live: boolean;
  /** After the tile's text, for screen readers: whose pair it is. */
  claimedBy?: string;
  onPick: () => void;
}) {
  const pickable = live && state === "free";

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${tile.text.text}${claimedBy ?? ""}`}
      accessibilityState={{ selected, disabled: !pickable }}
      disabled={!pickable}
      onPress={onPick}
      style={[styles.tile, selected && MARK.waiting, MARK[state]]}
    >
      <LangText
        t={tile.text}
        numberOfLines={2}
        adjustsFontSizeToFit
        minimumFontScale={0.6}
        style={[
          styles.text,
          (state === "dead" || state === "dimmed") && styles.deadText,
        ]}
      />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  grid: { flex: 1, alignSelf: "stretch", gap: 8 },
  row: { flex: 1, flexDirection: "row", gap: 10 },
  tile: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    minHeight: 40,
    paddingHorizontal: 6,
    backgroundColor: colors.board,
    borderWidth: BORDER,
    borderColor: colors.ink,
    boxShadow: pixelShadow(4, colors.ink),
  },
  text: {
    fontSize: 18,
    lineHeight: 22,
    color: colors.ink,
    textAlign: "center",
  },
  deadText: { color: colors.muted },
});
