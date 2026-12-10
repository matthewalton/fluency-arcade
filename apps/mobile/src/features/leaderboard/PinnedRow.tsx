import type { YourRow } from "@fluency-arcade/core/features/leaderboard/leaderboard";
import { StyleSheet, Text, View } from "react-native";
import { useTranslations } from "use-intl";

import { PixelButton } from "@/components/ui/PixelButton";
import { BORDER, colors, fonts, pixelShadow } from "@/theme/theme";

import { rowLabel } from "./labels";
import { rowStyles } from "./rowStyles";

/**
 * The account's own row under the top 10: its rank and best, or START
 * GAUNTLET with no run yet; an empty row until read. The server's sign-in
 * row is for the web's guests: the app has none (ADR 0008).
 */
export function PinnedRow({
  you,
  onPlay,
}: {
  you: YourRow | undefined;
  onPlay: () => void;
}) {
  const t = useTranslations();

  return (
    <View
      accessible={you?.kind === "ranked"}
      accessibilityLabel={
        you?.kind === "ranked"
          ? `${t("leaderboard.yourRow")}. ${rowLabel(you, t)}`
          : t("leaderboard.yourRow")
      }
      style={[
        rowStyles.row,
        styles.you,
        you?.kind === "ranked" && styles.youRanked,
      ]}
    >
      {you != null && you.kind !== "signIn" && (
        <>
          <Text style={rowStyles.rank}>
            {you.kind === "ranked" ? you.rank : t("leaderboard.noRank")}
          </Text>
          <Text numberOfLines={1} style={[rowStyles.name, styles.youName]}>
            {you.username}
          </Text>
          {you.kind === "ranked" ? (
            <Text style={rowStyles.score}>{you.rounds}</Text>
          ) : (
            <PixelButton
              label={t("leaderboard.start")}
              onPress={onPlay}
              style={rowStyles.button}
              labelStyle={rowStyles.buttonLabel}
            />
          )}
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  // The account's row: quiet grey with no run, teal once ranked.
  you: {
    height: 44,
    marginRight: 4,
    backgroundColor: colors.track,
    borderWidth: BORDER,
    borderColor: colors.ink,
    boxShadow: pixelShadow(4, colors.ink),
  },
  youRanked: { backgroundColor: colors.player },
  youName: { fontFamily: fonts.pixelBold },
});
