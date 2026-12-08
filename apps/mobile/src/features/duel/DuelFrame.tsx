import type { ReactNode } from "react";
import { KeyboardAvoidingView, StyleSheet, Text, View } from "react-native";
import { useTranslations } from "use-intl";

import { PixelButton } from "@/components/ui/PixelButton";
import { SoundButton } from "@/features/sound/SoundButton";
import { BORDER, colors, fonts, pixelShadow } from "@/theme/theme";

/**
 * The frame every game plays in: BACK to the Single player area and the
 * sound button in the bar above the board, and the game's name on a plate set into the board's top edge. The
 * board shrinks to stay above the keyboard. `backLabel` names where BACK
 * goes for screen readers, the menu unless told.
 */
export function DuelFrame({
  name,
  onBack,
  backLabel,
  children,
}: {
  name: string;
  onBack: () => void;
  backLabel?: string;
  children: ReactNode;
}) {
  const t = useTranslations();

  return (
    <KeyboardAvoidingView behavior="padding" style={styles.fill}>
      <View style={styles.bar}>
        <PixelButton
          variant="quiet"
          label={`< ${t("nav.back")}`}
          accessibilityLabel={backLabel ?? t("menuAria")}
          onPress={onBack}
          style={styles.back}
        />
        <SoundButton />
      </View>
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
  bar: {
    flexDirection: "row",
    justifyContent: "space-between",
    // In line with the board's right edge, clear of its shadow.
    marginRight: 8,
  },
  back: { paddingHorizontal: 12 },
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
