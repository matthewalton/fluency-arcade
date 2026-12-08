import type { RoomChoice } from "@fluency-arcade/core/features/versus/versusRounds";
import type { PackShell } from "@fluency-arcade/core/packs/types";
import { StyleSheet, Text } from "react-native";
import { useTranslations } from "use-intl";

import { colors, fonts } from "@/theme/theme";

/** The room's settings in one line: RANDOM, the game, Word Strike's direction or Typing race's text, and the difficulty. */
export function RoomSettingsLine({
  settings,
  pack,
  onBoard = false,
}: {
  settings: RoomChoice;
  pack: PackShell;
  /** On the light board at game over, in ink; otherwise on the dark grid. */
  onBoard?: boolean;
}) {
  const t = useTranslations();
  const { base, target } = pack.meta;
  const [from, to] =
    settings.direction === "toTarget" ? [base, target] : [target, base];
  const game = [
    settings.random ? t("versus.random") : null,
    t(`modes.${settings.minigame}`).toUpperCase(),
  ];

  return (
    <Text style={[styles.line, onBoard && styles.ink]}>
      {game.filter((p) => p != null).join(" · ")}
      {" · "}
      {settings.minigame === "word-strike" && (
        // The languages' own names are words, in the words font.
        <Text style={styles.words}>
          {`${from.nativeName} → ${to.nativeName} · `}
        </Text>
      )}
      {settings.minigame === "typing-race" &&
        `${t(`race.texts.${settings.raceText}`)} · `}
      {t(`difficulty.names.${settings.difficulty}`)}
    </Text>
  );
}

const styles = StyleSheet.create({
  line: {
    marginRight: 8,
    fontFamily: fonts.pixel,
    fontSize: 15,
    letterSpacing: 1,
    color: colors.line,
    textAlign: "center",
  },
  ink: { marginRight: 0, color: colors.ink },
  words: { fontFamily: fonts.words, letterSpacing: 0 },
});
