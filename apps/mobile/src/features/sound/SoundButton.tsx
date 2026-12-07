import { Pressable, StyleSheet, View } from "react-native";
import { useTranslations } from "use-intl";

import { PixelArt } from "@/components/ui/PixelArt";
import { useSettings } from "@/features/settings/SettingsProvider";
import { BORDER, colors } from "@/theme/theme";

import { playSound } from "./sound";

/** The pixel speaker, the web's 9 × 7: its body, then the waves (on) or a small × (off) beside it. */
const SPEAKER = [
  "000010000",
  "000110000",
  "111110000",
  "111110000",
  "111110000",
  "000110000",
  "000010000",
] as const;
const WAVES = [
  "000000000",
  "000000001",
  "000000101",
  "000000101",
  "000000101",
  "000000001",
  "000000000",
] as const;
const CROSS = [
  "000000000",
  "000000000",
  "000000101",
  "000000010",
  "000000101",
  "000000000",
  "000000000",
] as const;

/**
 * The sound button: turns sound effects and UI sounds on or off on this
 * device (ADR 0016). It plays no click of its own: turning sound on beeps,
 * so the player hears it works. Its name never changes; its checked state
 * says whether sound is on. Speech in Listening plays either way.
 */
export function SoundButton() {
  const t = useTranslations();
  const { sound, setSoundOn } = useSettings();
  const on = sound === "on";

  return (
    <Pressable
      accessibilityRole="togglebutton"
      accessibilityLabel={t("sound.buttonAria")}
      accessibilityState={{ checked: on }}
      onPress={() => {
        setSoundOn(!on);

        if (!on) {
          playSound("count");
        }
      }}
      style={({ pressed }) => [styles.button, pressed && styles.pressed]}
    >
      <View>
        <PixelArt rows={SPEAKER} px={3} color={colors.board} />
        <View style={StyleSheet.absoluteFill}>
          <PixelArt
            rows={on ? WAVES : CROSS}
            px={3}
            color={on ? colors.accent : colors.board}
          />
        </View>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    alignItems: "center",
    justifyContent: "center",
    minWidth: 44,
    minHeight: 44,
    borderWidth: BORDER,
    borderColor: colors.line,
  },
  pressed: { transform: [{ translateX: 2 }, { translateY: 2 }] },
});
