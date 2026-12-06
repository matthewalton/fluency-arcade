import { lineFor } from "@fluency-arcade/core/features/coach/gameOverLine";
import {
  gameOverTip,
  missedIds,
} from "@fluency-arcade/core/features/coach/gameOverTip";
import type { DuelState } from "@fluency-arcade/core/game/duel";
import type { LanguagePack } from "@fluency-arcade/core/packs/types";
import { useQuery } from "@tanstack/react-query";
import { Image, StyleSheet, Text, View } from "react-native";
import { useTranslations } from "use-intl";

import { LangText } from "@/components/LangText";
import { PixelButton } from "@/components/ui/PixelButton";
import { coachRounds, gameOverReadsQuery } from "@/features/duel/accountSaves";
import { BORDER, colors, fonts } from "@/theme/theme";

import stik from "../../../assets/brand/stik.png";

/**
 * Stik's coach row at game over: one tip about the game just played, under
 * the result, as on the web. An account's tip names a word it missed (again)
 * or cheers a new best; a guest's asks to sign in. Laid out at the tip's own
 * size before the account's misses arrive, so the review list never moves.
 */
export function GameOverCoach({
  state,
  pack,
  signedIn,
  onOpenSignIn,
}: {
  state: DuelState;
  pack: LanguagePack;
  signedIn: boolean;
  onOpenSignIn: () => void;
}) {
  const t = useTranslations();
  const rounds = coachRounds(state);
  // A guest's tip comes from this game alone (ADR 0008): nothing is read.
  const missed = signedIn ? missedIds(rounds) : [];
  const { data } = useQuery(
    gameOverReadsQuery(pack.meta.id, missed, state.startedAt),
  );
  const known = missed.length === 0 || data !== undefined;
  // Until the misses are in, the tip they will most likely give (a word missed for the first time) holds the row's size.
  const totals = signedIn ? (data?.totals ?? {}) : null;
  const tip = gameOverTip(
    { rounds, newBest: state.newBest, daily: null },
    totals,
  );
  const note = "itemId" in tip ? (data?.notes[tip.itemId] ?? null) : null;
  const line = lineFor(tip, pack, state.startedAt, note, t);
  const guest = tip.kind === "guest" || tip.kind === "guestMissed";

  return (
    <View style={styles.row}>
      <Image
        source={stik}
        accessibilityElementsHidden
        importantForAccessibility="no"
        style={styles.stik}
      />
      <View style={[styles.bubble, !known && styles.unseen]}>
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
        {guest && (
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
  row: { flexDirection: "row", alignItems: "flex-start", gap: 10 },
  // Stik's art is 40 × 44 pixels, drawn at 2 points each.
  stik: { width: 80, height: 88 },
  bubble: {
    flex: 1,
    gap: 10,
    padding: 10,
    backgroundColor: colors.strip,
    borderWidth: BORDER,
    borderColor: colors.ink,
  },
  unseen: { opacity: 0 },
  text: { fontFamily: fonts.words, fontSize: 16, color: colors.ink },
  missed: { color: colors.wrongInk },
  good: { color: colors.playerInk },
  action: { alignSelf: "flex-start", minHeight: 40, marginBottom: 4 },
  actionLabel: { fontSize: 16 },
});
