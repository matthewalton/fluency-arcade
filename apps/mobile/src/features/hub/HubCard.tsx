import type { ReactNode } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";

import { PixelArt } from "@/components/ui/PixelArt";
import { BORDER, colors, fonts, pixelShadow } from "@/theme/theme";

/** A card's 3 × 5 chevron: it opens an area. */
const CHEVRON_ROWS = ["100", "010", "001", "010", "100"] as const;

/**
 * One of the hub's cards: its icon, its name and one short line, and the
 * chevron, there in every state so the card never changes shape. `light` is
 * SINGLE PLAYER's white card; the others are dark, edged in `edge`, with a
 * shadow in `shadow` (the edge's colour unless it says otherwise). `dim`
 * greys the name (today's daily is done). Without `onPress` the card opens
 * nothing; without a `line` it is a frame still loading, kept from screen
 * readers. `lineLabel` is what screen readers hear in place of `line`, when
 * the line is written short ("next in 5h").
 */
export function HubCard({
  icon,
  name,
  line,
  lineLabel,
  edge,
  shadow = edge,
  light = false,
  dim = false,
  onPress,
}: {
  icon: ReactNode;
  name: string;
  line: string | null;
  lineLabel?: string;
  edge: string;
  shadow?: string;
  light?: boolean;
  dim?: boolean;
  onPress?: () => void;
}) {
  const ink = light ? colors.ink : dim ? colors.line : colors.board;
  const box = [
    styles.card,
    light && styles.light,
    { borderColor: edge, boxShadow: pixelShadow(8, shadow) },
  ];
  const label = line == null ? undefined : `${name}. ${lineLabel ?? line}`;
  const parts = (
    <>
      {icon}
      <View style={styles.text}>
        <Text style={[styles.name, { color: ink }]}>{name}</Text>
        <Text
          numberOfLines={dim ? 1 : undefined}
          style={[styles.line, light && styles.lightLine]}
        >
          {line ?? " "}
        </Text>
      </View>
      <PixelArt rows={CHEVRON_ROWS} px={4} color={ink} />
    </>
  );

  if (!onPress) {
    return (
      <View
        accessible={line != null}
        accessibilityLabel={label}
        accessibilityElementsHidden={line == null}
        importantForAccessibility={line == null ? "no-hide-descendants" : "yes"}
        style={box}
      >
        {parts}
      </View>
    );
  }

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      style={({ pressed }) => [box, pressed && styles.pressed]}
    >
      {parts}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: "row",
    alignItems: "center",
    gap: 18,
    minHeight: 104,
    paddingHorizontal: 20,
    paddingVertical: 18,
    backgroundColor: colors.tile,
    borderWidth: BORDER,
  },
  light: { backgroundColor: colors.board },
  // Pressed in: the card moves onto its shadow.
  pressed: { transform: [{ translateX: 2 }, { translateY: 2 }] },
  text: { flex: 1, gap: 6 },
  name: { fontFamily: fonts.pixelBold, fontSize: 22, letterSpacing: 4 },
  line: { fontFamily: fonts.words, fontSize: 16, color: colors.line },
  lightLine: { color: colors.ink },
});
