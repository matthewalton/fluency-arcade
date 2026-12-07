import type {
  gameCards,
  GamePick,
} from "@fluency-arcade/core/features/versus/gameCards";
import { Pressable, StyleSheet, Text, View } from "react-native";

import { PixelArt } from "@/components/ui/PixelArt";
import { colors, fonts, pixelShadow } from "@/theme/theme";

import { GAME_ICONS } from "./gameIcons";

/** RANDOM's tick, 7 × 6. */
const TICK_ROWS = [
  "0000001",
  "0000010",
  "1000100",
  "0101000",
  "0010000",
  "0000000",
] as const;
/** An icon pixel, as the web's phone step draws it. */
const ICON_PX = 3;

/** A card's icon: its main shape, and the second over it. */
function GameIcon({
  pick,
  ink,
  second,
}: {
  pick: GamePick;
  ink: string;
  second: string;
}) {
  const icon = GAME_ICONS[pick];

  return (
    <View>
      <PixelArt rows={icon.main} px={ICON_PX} color={ink} />
      <View style={StyleSheet.absoluteFill}>
        <PixelArt rows={icon.second} px={ICON_PX} color={second} />
      </View>
    </View>
  );
}

/** One card: picked gold, ticked under RANDOM, or greyed. */
export function GameCard({
  card: c,
  random,
  name,
  onPress,
}: {
  card: ReturnType<typeof gameCards>[number];
  random: boolean;
  name: string;
  onPress: () => void;
}) {
  const asTick = c.tick !== "hidden";
  const ink = c.disabled
    ? colors.muted
    : c.on
      ? colors.ink
      : c.tick === "on"
        ? colors.line
        : "#8a7fa6";
  const hole = c.on ? colors.accent : colors.screen;
  const accent = c.disabled
    ? colors.muted
    : c.on
      ? colors.playerInk
      : colors.player;

  return (
    <Pressable
      // A ticked game is a checkbox, RANDOM while picked a pressed button, any other card a radio.
      accessibilityRole={asTick ? "checkbox" : random ? "button" : "radio"}
      accessibilityState={{
        disabled: c.disabled,
        checked: asTick ? c.tick === "on" : random ? undefined : c.on,
        selected: random && !asTick ? true : undefined,
      }}
      accessibilityLabel={name}
      disabled={c.disabled}
      onPress={onPress}
      style={[styles.card, c.tick === "on" && styles.ticked, c.on && styles.on]}
    >
      <GameIcon
        pick={c.pick}
        ink={ink}
        second={GAME_ICONS[c.pick].hole ? hole : accent}
      />
      <View
        style={[
          styles.tick,
          !asTick && styles.hidden,
          c.tick === "on" && styles.tickOn,
        ]}
      >
        {c.tick === "on" && (
          <PixelArt rows={TICK_ROWS} px={1.5} color={colors.ink} />
        )}
      </View>
      <Text
        style={[
          styles.name,
          {
            color: c.disabled ? colors.muted : c.on ? colors.ink : colors.board,
          },
        ]}
      >
        {name}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    flex: 1,
    height: 88,
    justifyContent: "space-between",
    paddingTop: 9,
    paddingHorizontal: 8,
    paddingBottom: 7,
    backgroundColor: colors.screen,
    borderWidth: 3,
    borderColor: colors.muted,
  },
  ticked: { borderColor: colors.line },
  on: {
    backgroundColor: colors.accent,
    borderColor: colors.ink,
    boxShadow: pixelShadow(4),
  },
  tick: {
    position: "absolute",
    top: 7,
    right: 7,
    width: 18,
    height: 18,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 2,
    borderColor: colors.line,
  },
  tickOn: { backgroundColor: colors.player },
  hidden: { opacity: 0 },
  name: {
    fontFamily: fonts.pixelBold,
    fontSize: 11,
    lineHeight: 14,
    letterSpacing: 1,
  },
});
