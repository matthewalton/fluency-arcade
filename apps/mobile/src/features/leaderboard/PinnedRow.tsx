import type { YourRow } from "@fluency-arcade/core/features/leaderboard/leaderboard";
import { StyleSheet, Text, View } from "react-native";
import { useTranslations } from "use-intl";

import { PixelButton } from "@/components/ui/PixelButton";
import { BORDER, colors, fonts, pixelShadow } from "@/theme/theme";

import { rowStyles } from "./rowStyles";

/** The viewer's own row under the top 10: their rank and best, START GAUNTLET with no run yet, or SIGN IN for a guest; an empty row until read. */
export function PinnedRow({
  you,
  onPlay,
  onOpenSignIn,
}: {
  you: YourRow | undefined;
  onPlay: () => void;
  onOpenSignIn: () => void;
}) {
  const t = useTranslations();

  return (
    <View
      accessible={you?.kind === "ranked"}
      accessibilityLabel={t("leaderboard.yourRow")}
      style={[
        rowStyles.row,
        styles.you,
        you?.kind === "ranked" && styles.youRanked,
      ]}
    >
      {you && (
        <>
          <Text style={rowStyles.rank}>
            {you.kind === "ranked" ? you.rank : t("leaderboard.noRank")}
          </Text>
          <Text
            numberOfLines={1}
            style={[
              rowStyles.name,
              styles.youName,
              you.kind === "signIn" && styles.youGuest,
            ]}
          >
            {you.kind === "signIn" ? t("leaderboard.you") : you.username}
          </Text>
          {you.kind === "ranked" && (
            <Text style={rowStyles.score}>{you.rounds}</Text>
          )}
          {you.kind === "start" && (
            <PixelButton
              label={t("leaderboard.start")}
              onPress={onPlay}
              style={rowStyles.button}
              labelStyle={rowStyles.buttonLabel}
            />
          )}
          {you.kind === "signIn" && (
            <PixelButton
              label={t("leaderboard.signIn")}
              onPress={onOpenSignIn}
              style={[rowStyles.button, styles.signIn]}
              labelStyle={rowStyles.buttonLabel}
            />
          )}
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  // The viewer's row: quiet grey with no run (or a guest), teal once ranked.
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
  youGuest: { color: colors.quietInk },
  // SIGN IN is a white box on the grey row.
  signIn: { backgroundColor: colors.board, boxShadow: "none" },
});
