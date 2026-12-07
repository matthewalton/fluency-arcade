import type { Direction } from "@fluency-arcade/core/game/types";
import type { LanguageInfo, PackShell } from "@fluency-arcade/core/packs/types";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { useTranslations } from "use-intl";

import { usePlaySound } from "@/features/sound/usePlaySound";
import { BORDER, colors, fonts } from "@/theme/theme";

/**
 * Word Strike's direction switch: off asks base → target, on target → base,
 * and the label reads the way rounds are asked now.
 */
export function DirectionSwitch({
  pack,
  value,
  onChange,
}: {
  pack: PackShell;
  value: Direction;
  onChange: (direction: Direction) => void;
}) {
  const t = useTranslations();
  const { base, target } = pack.meta;
  const on = value === "toBase";
  const [from, to] = on ? [target, base] : [base, target];
  const playSound = usePlaySound();

  return (
    <Pressable
      accessibilityRole="switch"
      accessibilityLabel={t("directionSwitch")}
      accessibilityValue={{ text: `${from.name} → ${to.name}` }}
      accessibilityState={{ checked: on }}
      onPress={() => {
        playSound("toggle");
        onChange(on ? "toTarget" : "toBase");
      }}
      style={styles.row}
    >
      <View style={styles.label}>
        <Name language={from} />
        <Text style={styles.arrow}>→</Text>
        <Name language={to} />
      </View>
      <View style={[styles.track, on && styles.trackOn]}>
        <View style={[styles.knob, on && styles.knobOn]} />
      </View>
    </Pressable>
  );
}

/** A language's own name, in its language. */
function Name({ language }: { language: LanguageInfo }) {
  return (
    <Text
      accessibilityLanguage={language.code}
      numberOfLines={1}
      style={[styles.name, { writingDirection: language.dir }]}
    >
      {language.nativeName}
    </Text>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
    minHeight: 52,
    paddingHorizontal: 12,
    borderWidth: BORDER,
    borderColor: colors.line,
  },
  label: { flexShrink: 1, flexDirection: "row", alignItems: "center", gap: 8 },
  name: {
    flexShrink: 1,
    fontFamily: fonts.words,
    fontSize: 17,
    color: colors.board,
  },
  arrow: { fontFamily: fonts.pixelBold, fontSize: 18, color: colors.accent },
  track: {
    width: 52,
    height: 28,
    padding: 2,
    borderWidth: BORDER,
    borderColor: colors.line,
  },
  trackOn: { alignItems: "flex-end", backgroundColor: colors.accent },
  knob: { width: 16, height: 16, backgroundColor: colors.line },
  knobOn: { backgroundColor: colors.ink },
});
