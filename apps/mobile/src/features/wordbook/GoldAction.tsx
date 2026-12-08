import { Pressable, StyleSheet, Text } from "react-native";

import { PixelArt } from "@/components/ui/PixelArt";
import { usePlaySound } from "@/features/sound/usePlaySound";
import { BORDER, colors, fonts, pixelShadow } from "@/theme/theme";

/** PRACTISE's 4 × 7 play mark, the web's. */
const PLAY_ROWS = [
  "1000",
  "1100",
  "1110",
  "1111",
  "1110",
  "1100",
  "1000",
] as const;

/** FOCUS TODAY's gold action, PLAY or PRACTISE (with its play mark). */
export function GoldAction({
  label,
  icon = false,
  disabled = false,
  accessibilityLabel,
  onPress,
}: {
  label: string;
  icon?: boolean;
  disabled?: boolean;
  accessibilityLabel?: string;
  onPress: () => void;
}) {
  const playSound = usePlaySound();

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={() => {
        playSound("click");
        onPress();
      }}
      style={[styles.action, disabled && styles.disabled]}
    >
      {icon && <PixelArt rows={PLAY_ROWS} px={2} color={colors.ink} />}
      <Text style={styles.actionLabel}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  action: {
    flexDirection: "row",
    alignItems: "center",
    alignSelf: "flex-start",
    gap: 10,
    height: 44,
    paddingHorizontal: 22,
    backgroundColor: colors.accent,
    borderWidth: BORDER,
    borderColor: colors.ink,
    boxShadow: pixelShadow(4, colors.ink),
  },
  disabled: { opacity: 0.5 },
  actionLabel: {
    fontFamily: fonts.pixelBold,
    fontSize: 16,
    letterSpacing: 2,
    color: colors.ink,
  },
});
