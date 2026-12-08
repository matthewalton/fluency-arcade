import { WORDBIES_ID } from "@fluency-arcade/core/config/game";
import { useQuery } from "@tanstack/react-query";
import { useRouter } from "expo-router";
import type { ReactNode } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { useTranslations } from "use-intl";

import { AreaHeader } from "@/components/AreaHeader";
import { Screen } from "@/components/Screen";
import { PixelArt } from "@/components/ui/PixelArt";
import { useSignedIn } from "@/features/account/authClient";
import { bestQuery } from "@/features/duel/accountSaves";
import { BORDER, colors, fonts, pixelShadow } from "@/theme/theme";

import { MinigamesWindow, WordbiesWindow } from "./DoorWindows";

/** The door's 3 × 5 chevron after its action. */
const CHEVRON_ROWS = ["100", "010", "001", "010", "100"] as const;

/** One door: its window, name, one line and its action, in the door's colours. */
function Door({
  window,
  name,
  line,
  action,
  light,
  onPress,
}: {
  window: ReactNode;
  name: string;
  line: string;
  action: string;
  /** MINIGAMES' white card; WORDBIES is a dark door edged gold. */
  light: boolean;
  onPress: () => void;
}) {
  const ink = light ? colors.ink : colors.board;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${name}. ${line}`}
      onPress={onPress}
      style={({ pressed }) => [
        styles.door,
        light ? styles.light : styles.dark,
        pressed && styles.pressed,
      ]}
    >
      {window}
      <Text style={[styles.name, { color: ink }]}>{name}</Text>
      <Text style={[styles.line, light && styles.lineOnLight]}>{line}</Text>
      <View style={styles.action}>
        <Text style={[styles.actionText, light && { color: ink }]}>
          {action}
        </Text>
        <PixelArt
          rows={CHEVRON_ROWS}
          px={4}
          color={light ? ink : colors.accent}
        />
      </View>
    </Pressable>
  );
}

/**
 * The Single player doors page (round 53, `Wd53DoorsApp`): WORDBIES opens a
 * Wordbies run and shows an account's best score in this pack; MINIGAMES
 * opens the minigames area.
 */
export function SinglePlayerDoors({ packId }: { packId: string }) {
  const t = useTranslations();
  const router = useRouter();
  const signedIn = useSignedIn();
  // Undefined for a guest, who has no best, and until it loads: no plate.
  const { data: best } = useQuery(bestQuery(packId, WORDBIES_ID, signedIn));

  return (
    <Screen>
      <AreaHeader title={t("nav.single")} strip={colors.accent} />
      <ScrollView
        accessibilityLabel={t("singlePlayer.modesLabel")}
        style={styles.scroll}
        contentContainerStyle={styles.doors}
      >
        <Door
          window={<WordbiesWindow best={best} />}
          name={t("wordbies.name")}
          line={t("singlePlayer.wordbiesLine")}
          action={t("singlePlayer.wordbiesAction")}
          light={false}
          onPress={() => router.push("/wordbies")}
        />
        <Door
          window={<MinigamesWindow />}
          name={t("singlePlayer.minigames")}
          line={t("singlePlayer.minigamesLine")}
          action={t("singlePlayer.minigamesAction")}
          light
          onPress={() => router.push("/play")}
        />
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  // Clear of the title strip's shadow.
  scroll: { marginTop: 12 },
  doors: { gap: 26, paddingTop: 14, paddingRight: 10, paddingBottom: 20 },
  door: {
    gap: 10,
    paddingHorizontal: 18,
    paddingTop: 18,
    paddingBottom: 16,
    borderWidth: BORDER,
    borderColor: colors.accent,
  },
  dark: {
    backgroundColor: colors.tile,
    boxShadow: pixelShadow(10, colors.accent),
  },
  light: { backgroundColor: colors.board, boxShadow: pixelShadow(10) },
  // Pressed in: the door moves onto its shadow.
  pressed: { transform: [{ translateX: 2 }, { translateY: 2 }] },
  name: { fontFamily: fonts.pixelBold, fontSize: 28, letterSpacing: 4 },
  line: { fontFamily: fonts.words, fontSize: 17, color: colors.line },
  lineOnLight: { color: colors.softInk },
  action: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "flex-end",
    gap: 12,
    marginTop: 4,
  },
  actionText: {
    fontFamily: fonts.pixelBold,
    fontSize: 18,
    letterSpacing: 2,
    color: colors.accent,
  },
});
