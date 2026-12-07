import { lineFor } from "@fluency-arcade/core/features/coach/gameOverLine";
import {
  type GameOverGame,
  gameOverTip,
  missedIds,
} from "@fluency-arcade/core/features/coach/gameOverTip";
import type { LanguagePack } from "@fluency-arcade/core/packs/types";
import { useQuery } from "@tanstack/react-query";
import { Image, StyleSheet, Text, View } from "react-native";
import { useTranslations } from "use-intl";

import { LangText } from "@/components/LangText";
import { PixelButton } from "@/components/ui/PixelButton";
import { gameOverReadsQuery } from "@/features/duel/accountSaves";
import { BORDER, colors, fonts, pixelShadow } from "@/theme/theme";

import stik from "../../../assets/brand/stik.png";

/**
 * Stik's coach row at game over, one framed panel as on the web: one tip about the game just played, under
 * the result, as on the web. An account's tip names a word it missed (again)
 * or cheers a new best; a guest's asks to sign in. Laid out at the tip's own
 * size before the account's misses arrive, so the review list never moves.
 */
export function GameOverCoach({
  game,
  pack,
  signedIn,
  kept = true,
  onOpenSignIn,
}: {
  /** The game just played (a duel or a Typing race run): when it started, each round's item and whether it was right, and whether it beat the best. */
  game: Omit<GameOverGame, "daily"> & { startedAt: number };
  pack: LanguagePack;
  signedIn: boolean;
  /** Whether the game reaches the account's word history. A Gauntlet run's rounds don't yet (only the run is saved), so every player gets a guest's tip. */
  kept?: boolean;
  onOpenSignIn: () => void;
}) {
  const t = useTranslations();
  const { startedAt, rounds, newBest } = game;
  const keeps = signedIn && kept;
  // A guest's tip comes from this game alone (ADR 0008): nothing is read.
  const missed = keeps ? missedIds(rounds) : [];
  const { data } = useQuery(
    gameOverReadsQuery(pack.meta.id, missed, startedAt),
  );
  const known = missed.length === 0 || data !== undefined;
  // Until the misses are in, the tip they will most likely give (a word missed for the first time) holds the row's size.
  const totals = keeps ? (data?.totals ?? {}) : null;
  const tip = gameOverTip({ rounds, newBest, daily: null }, totals);
  const note = "itemId" in tip ? (data?.notes[tip.itemId] ?? null) : null;
  const line = lineFor(tip, pack, startedAt, note, t);
  const guest = tip.kind === "guest" || tip.kind === "guestMissed";

  return (
    <View style={styles.row}>
      <Image
        source={stik}
        accessibilityElementsHidden
        importantForAccessibility="no"
        style={styles.stik}
      />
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
        {guest && !signedIn && (
          <PixelButton
            label={t("coach.signIn")}
            onPress={onOpenSignIn}
            style={styles.action}
            labelStyle={styles.actionLabel}
          />
        )}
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
  // Stik's art is 40 × 44 pixels, drawn at 2 points each.
  stik: { width: 80, height: 88 },
  bubble: { flex: 1, gap: 10 },
  unseen: { opacity: 0 },
  text: { fontFamily: fonts.words, fontSize: 16, color: colors.ink },
  missed: { color: colors.wrongInk },
  good: { color: colors.playerInk },
  action: { alignSelf: "flex-start", minHeight: 40, marginBottom: 4 },
  actionLabel: { fontSize: 16 },
});
