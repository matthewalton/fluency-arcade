import { Pressable, StyleSheet } from "react-native";
import { useTranslations } from "use-intl";

import { BORDER, colors } from "@/theme/theme";

import { Speaker } from "./Speaker";
import { useSoundToggle } from "./useSoundToggle";

/**
 * The sound button: turns sound effects and UI sounds on or off on this
 * device. Its name never changes; its checked state says whether sound is
 * on. Speech in Listening plays either way. `frameless` draws it as round
 * 54 option A's glyph (a game bar's): a lilac speaker with no 4px box,
 * yellow while pressed.
 */
export function SoundButton({ frameless = false }: { frameless?: boolean }) {
  const t = useTranslations();
  const { on, toggle } = useSoundToggle();

  return (
    <Pressable
      accessibilityRole="togglebutton"
      accessibilityLabel={t("sound.buttonAria")}
      accessibilityState={{ checked: on }}
      onPress={toggle}
      style={({ pressed }) => [
        styles.button,
        !frameless && styles.framed,
        pressed && !frameless && styles.pressed,
      ]}
    >
      {({ pressed }) => (
        <Speaker
          on={on}
          color={
            frameless ? (pressed ? colors.accent : colors.line) : colors.board
          }
          waveColor={colors.accent}
        />
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    alignItems: "center",
    justifyContent: "center",
    minWidth: 44,
    minHeight: 44,
  },
  framed: { borderWidth: BORDER, borderColor: colors.line },
  pressed: { transform: [{ translateX: 2 }, { translateY: 2 }] },
});
