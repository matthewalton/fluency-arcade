import { GAME_NAME } from "@fluency-arcade/core/config/game";
import { Share, StyleSheet, Text, View } from "react-native";
import { useTranslations } from "use-intl";

import { PixelButton } from "@/components/ui/PixelButton";
import { API_URL } from "@/features/account/authClient";
import { BORDER, colors, fonts } from "@/theme/theme";

/**
 * The room code in four tiles, and SHARE, which opens the phone's own share
 * sheet with the code and the room's web link (a friend with the app types
 * the code; the link opens the web room).
 */
export function RoomCodeRow({ code }: { code: string }) {
  const t = useTranslations();

  const share = async () => {
    const url = `${API_URL}/versus/${code}`;

    try {
      await Share.share({
        title: t("versus.shareTitle", { game: GAME_NAME }),
        message: t("versus.shareMessage", { game: GAME_NAME, code, url }),
      });
    } catch {
      // The sheet couldn't open: the code is on screen to read out.
    }
  };

  return (
    <View style={styles.row}>
      <Text style={styles.heading}>{t("versus.codeHeading")}</Text>
      <View
        accessible
        accessibilityRole="image"
        accessibilityLabel={t("versus.codeAria", {
          letters: Array.from(code).join(" "),
        })}
        style={styles.tiles}
      >
        {/* Index keys: the code is fixed while shown. */}
        {Array.from(code).map((c, i) => (
          <Text key={i} style={styles.tile}>
            {c}
          </Text>
        ))}
      </View>
      <PixelButton
        label={t("versus.share")}
        onPress={() => void share()}
        style={styles.share}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  row: { alignItems: "center", gap: 12 },
  heading: {
    fontFamily: fonts.pixelBold,
    fontSize: 16,
    letterSpacing: 3,
    color: colors.line,
  },
  tiles: { flexDirection: "row", gap: 8 },
  tile: {
    width: 56,
    height: 64,
    fontFamily: fonts.words,
    fontSize: 44,
    lineHeight: 58,
    color: colors.ink,
    textAlign: "center",
    backgroundColor: colors.accent,
    borderWidth: BORDER,
    borderColor: colors.ink,
  },
  share: { alignSelf: "stretch", minHeight: 50, marginRight: 8 },
});
