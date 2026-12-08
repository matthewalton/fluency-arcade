import { HEART_ROWS } from "@fluency-arcade/core/config/pixelArt";
import { useRouter } from "expo-router";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { useTranslations } from "use-intl";

import { AreaHeader } from "@/components/AreaHeader";
import { Screen } from "@/components/Screen";
import { PixelArt } from "@/components/ui/PixelArt";
import { BORDER, colors, fonts, pixelShadow } from "@/theme/theme";

/** The door's 3 × 5 chevron after its action. */
const CHEVRON_ROWS = ["100", "010", "001", "010", "100"] as const;

/**
 * The Multiplayer page (board ArMpPickADesk at phone width): one door so far,
 * VERSUS, which opens the Versus page; the Arena door comes with Arena in
 * the app.
 */
export function Multiplayer() {
  const t = useTranslations();
  const router = useRouter();
  const name = t("nav.versus");
  const line = t("multiplayer.versusLine");

  return (
    <Screen>
      <AreaHeader
        title={t("nav.multiplayer")}
        strip={colors.player}
        shadow={colors.rival}
      />
      <View
        accessibilityLabel={t("multiplayer.modesLabel")}
        style={styles.doors}
      >
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`${name}. ${line}`}
          onPress={() => router.push("/versus")}
          style={({ pressed }) => [styles.door, pressed && styles.pressed]}
        >
          <PixelArt rows={HEART_ROWS} px={10} color={colors.rival} />
          <Text style={styles.name}>{name}</Text>
          <Text style={styles.line}>{line}</Text>
          <View style={styles.action}>
            <Text style={styles.actionText}>
              {t("multiplayer.versusAction")}
            </Text>
            <PixelArt rows={CHEVRON_ROWS} px={4} color={colors.accent} />
          </View>
        </Pressable>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  doors: { flex: 1, justifyContent: "center", paddingRight: 10 },
  door: {
    gap: 10,
    minHeight: 280,
    padding: 24,
    backgroundColor: colors.tile,
    borderWidth: BORDER,
    borderColor: colors.rival,
    boxShadow: pixelShadow(10, colors.rival),
  },
  // Pressed in: the door moves onto its shadow.
  pressed: { transform: [{ translateX: 2 }, { translateY: 2 }] },
  name: {
    marginTop: "auto",
    fontFamily: fonts.pixelBold,
    fontSize: 30,
    letterSpacing: 4,
    color: colors.board,
  },
  line: { fontFamily: fonts.words, fontSize: 18, color: colors.line },
  action: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "flex-end",
    gap: 12,
    marginTop: 8,
  },
  actionText: {
    fontFamily: fonts.pixelBold,
    fontSize: 18,
    letterSpacing: 2,
    color: colors.accent,
  },
});
