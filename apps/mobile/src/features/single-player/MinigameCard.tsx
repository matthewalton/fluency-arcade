import { StyleSheet, Text, View } from "react-native";
import { useTranslations } from "use-intl";

import { PixelButton } from "@/components/ui/PixelButton";
import type { MobileMinigameId } from "@/game/minigames/mobileMinigames";
import { BORDER, colors, fonts, pixelShadow } from "@/theme/theme";

/** One minigame's card in the Single player area: its name, what you do in it, and PLAY. */
export function MinigameCard({
  id,
  language,
  onPlay,
}: {
  id: MobileMinigameId;
  /** The target language's name, for a description that names it. */
  language: string;
  onPlay: () => void;
}) {
  const t = useTranslations();
  const name = t(`modes.${id}`);

  return (
    <View style={styles.card}>
      <Text accessibilityRole="header" style={styles.name}>
        {name.toUpperCase()}
      </Text>
      <Text style={styles.description}>
        {t(`minigameInfo.${id}.description`, { language })}
      </Text>
      <PixelButton
        label={t("title.play")}
        accessibilityLabel={`${t("title.play")} ${name}`}
        onPress={onPlay}
      />
    </View>
  );
}

/** A card's place while the pack's words and gaps load: the same frame, empty. */
export function MinigameCardFallback() {
  return <View style={[styles.card, styles.fallback]} />;
}

const styles = StyleSheet.create({
  card: {
    gap: 12,
    padding: 18,
    backgroundColor: colors.board,
    borderWidth: BORDER,
    borderColor: colors.accent,
    boxShadow: pixelShadow(8, colors.accent),
  },
  fallback: { height: 172 },
  name: {
    fontFamily: fonts.pixelBold,
    fontSize: 24,
    letterSpacing: 4,
    color: colors.ink,
  },
  description: {
    fontFamily: fonts.words,
    fontSize: 16,
    lineHeight: 23,
    color: colors.ink,
  },
});
