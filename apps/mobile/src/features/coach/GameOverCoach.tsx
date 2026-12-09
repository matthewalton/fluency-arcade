import { lineFor } from "@fluency-arcade/core/features/coach/gameOverLine";
import {
  type GameOverGame,
  gameOverTip,
  missedIds,
} from "@fluency-arcade/core/features/coach/gameOverTip";
import type { LanguagePack } from "@fluency-arcade/core/packs/types";
import { useQuery } from "@tanstack/react-query";
import { StyleSheet, Text, View } from "react-native";
import { useTranslations } from "use-intl";

import { LangText } from "@/components/LangText";
import { gameOverReadsQuery } from "@/features/duel/accountSaves";
import { useReduceMotion } from "@/lib/useReduceMotion";
import { BORDER, colors, fonts, pixelShadow } from "@/theme/theme";

import { Stik } from "./Stik";

/**
 * Stik's coach row at game over, one framed panel as on the web: one tip about the game just played, under
 * the result, as on the web. An account's tip names a word it missed (again)
 * or cheers a new best. Laid out at the tip's own
 * size before the account's misses arrive, so the review list never moves.
 */
export function GameOverCoach({
  game,
  pack,
  kept = true,
}: {
  /** The game just played (a duel or a Typing race run): when it started, each round's item and whether it was right, and whether it beat the best. */
  game: Omit<GameOverGame, "daily"> & { startedAt: number };
  pack: LanguagePack;
  /** Whether the game reaches the account's word history. A Gauntlet run's rounds don't yet (only the run is saved), so its tip comes from the run alone, as core's guest tip does. */
  kept?: boolean;
}) {
  const t = useTranslations();
  const reduceMotion = useReduceMotion();
  const { startedAt, rounds, newBest } = game;
  // A game not kept is read from this game alone: nothing is read.
  const missed = kept ? missedIds(rounds) : [];
  const { data } = useQuery(
    gameOverReadsQuery(pack.meta.id, missed, startedAt),
  );
  const known = missed.length === 0 || data !== undefined;
  // Until the misses are in, the tip they will most likely give (a word missed for the first time) holds the row's size.
  const totals = kept ? (data?.totals ?? {}) : null;
  const tip = gameOverTip({ rounds, newBest, daily: null }, totals);
  const note = "itemId" in tip ? (data?.notes[tip.itemId] ?? null) : null;
  const line = lineFor(tip, pack, startedAt, note, t);

  return (
    <View style={styles.row}>
      <Stik pose="idle" still={reduceMotion} />
      <View
        // The tip that holds the row's size isn't read out before the real one is in.
        accessibilityElementsHidden={!known}
        importantForAccessibility={known ? "auto" : "no-hide-descendants"}
        style={[styles.bubble, !known && styles.unseen]}
      >
        <Text style={styles.text}>
          {/* Index keys: the tip's pieces are fixed while shown. */}
          {line.text.map((part, i) =>
            typeof part === "string" ? (
              part
            ) : (
              <LangText
                key={i}
                t={part}
                style={part.good ? styles.good : styles.missed}
              />
            ),
          )}
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  // One framed panel, as the web's coach strip: a lilac edge with its offset shadow.
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    marginRight: 6,
    marginBottom: 6,
    padding: 10,
    backgroundColor: colors.board,
    borderWidth: BORDER,
    borderColor: colors.line,
    boxShadow: pixelShadow(6, colors.line),
  },
  bubble: { flex: 1 },
  unseen: { opacity: 0 },
  text: { fontFamily: fonts.words, fontSize: 16, color: colors.ink },
  missed: { color: colors.wrongInk },
  good: { color: colors.playerInk },
});
