import type { ReactNode } from "react";
import { KeyboardAvoidingView, StyleSheet, Text, View } from "react-native";
import { useTranslations } from "use-intl";

import { PixelButton } from "@/components/ui/PixelButton";
import { BORDER, colors, fonts, pixelShadow } from "@/theme/theme";

/**
 * The frame every game plays in: BACK to the Single player area above the
 * board, and the game's name on a plate set into the board's top edge. The
 * board shrinks to stay above the keyboard.
 */
export function DuelFrame({
  name,
  onBack,
  children,
}: {
  name: string;
  onBack: () => void;
  children: ReactNode;
}) {
  const t = useTranslations();

  return (
    <KeyboardAvoidingView behavior="padding" style={styles.fill}>
      <PixelButton
        variant="quiet"
        label={`< ${t("nav.back")}`}
        accessibilityLabel={t("menuAria")}
        onPress={onBack}
        style={styles.back}
      />
      <View style={styles.board}>
        <Text accessibilityRole="header" style={styles.namePlate}>
          {name.toUpperCase()}
        </Text>
        {children}
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1, gap: 14 },
  back: { alignSelf: "flex-start", paddingHorizontal: 12 },
  board: {
    flex: 1,
    // Room for the board's shadow.
    marginRight: 8,
    marginBottom: 8,
    backgroundColor: colors.board,
    borderWidth: BORDER,
    borderColor: colors.ink,
    boxShadow: pixelShadow(8),
  },
  // The game's name on a dark plate set into the board's top edge.
  namePlate: {
    position: "absolute",
    top: -BORDER,
    alignSelf: "center",
    zIndex: 1,
    paddingHorizontal: 17,
    paddingTop: 5,
    paddingBottom: 3,
    fontFamily: fonts.pixelBold,
    fontSize: 16,
    letterSpacing: 2,
    color: colors.board,
    backgroundColor: colors.ink,
  },
});
