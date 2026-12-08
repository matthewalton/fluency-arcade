import type { ReactNode } from "react";
import {
  Pressable,
  type StyleProp,
  StyleSheet,
  Text,
  type TextStyle,
  type ViewStyle,
} from "react-native";

import { usePlaySound } from "@/features/sound/usePlaySound";
import { BORDER, colors, fonts, pixelShadow } from "@/theme/theme";

/**
 * The app's button: a hard-edged pixel block with an offset shadow.
 * `primary` is the gold action; `quiet` is an outlined control on the dark
 * grid, such as BACK. An `icon` goes before the label, such as PRACTISE's
 * play mark. A press clicks (ADR 0016), unless it is `silent`.
 */
export function PixelButton({
  label,
  icon,
  onPress,
  variant = "primary",
  disabled = false,
  silent = false,
  accessibilityLabel,
  style,
  labelStyle,
}: {
  label: string;
  icon?: ReactNode;
  onPress: () => void;
  variant?: "primary" | "quiet";
  disabled?: boolean;
  /** An answer control (GO): the answer's own duel sound plays, not a click. */
  silent?: boolean;
  accessibilityLabel?: string;
  style?: StyleProp<ViewStyle>;
  labelStyle?: StyleProp<TextStyle>;
}) {
  const playSound = usePlaySound();

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={() => {
        if (!silent) {
          playSound("click");
        }

        onPress();
      }}
      style={({ pressed }) => [
        styles.button,
        styles[variant],
        icon !== undefined && styles.withIcon,
        pressed && styles.pressed,
        disabled && styles.disabled,
        style,
      ]}
    >
      {icon}
      <Text
        style={[
          styles.label,
          variant === "quiet" && styles.quietLabel,
          labelStyle,
        ]}
      >
        {label}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    alignItems: "center",
    justifyContent: "center",
    minHeight: 44,
    paddingHorizontal: 18,
    paddingVertical: 8,
    borderWidth: BORDER,
  },
  primary: {
    backgroundColor: colors.accent,
    borderColor: colors.ink,
    boxShadow: pixelShadow(4),
  },
  quiet: { borderColor: colors.line },
  // The icon before the label, on one line.
  withIcon: { flexDirection: "row", gap: 10 },
  // Pressed in: the block moves onto its shadow.
  pressed: { transform: [{ translateX: 2 }, { translateY: 2 }] },
  disabled: { opacity: 0.55 },
  label: {
    fontFamily: fonts.pixelBold,
    fontSize: 22,
    letterSpacing: 2,
    color: colors.ink,
  },
  quietLabel: { fontFamily: fonts.pixel, fontSize: 16, color: colors.board },
});
