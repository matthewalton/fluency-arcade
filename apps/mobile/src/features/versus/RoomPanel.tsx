import { DIFFICULTIES, RACE_TEXTS } from "@fluency-arcade/core/config/game";
import type { PackShell } from "@fluency-arcade/core/packs/types";
import { StyleSheet, Text, View } from "react-native";
import { useTranslations } from "use-intl";

import { PixelButton } from "@/components/ui/PixelButton";
import { ToggleRow } from "@/components/ui/ToggleRow";
import { useSettings } from "@/features/settings/SettingsProvider";
import { DirectionSwitch } from "@/features/single-player/DirectionSwitch";
import { BORDER, colors, fonts, pixelShadow } from "@/theme/theme";

/**
 * The Versus page's settings panel (round 37, VsPickD, at phone width): the
 * difficulty, Word Strike's direction and Typing race's text when the room
 * may play them (the Single player area's remembered ones), then FIND
 * OPPONENT and CREATE ROOM, as the web's panel.
 */
export function RoomPanel({
  pack,
  showDirection,
  showRaceText,
  busy,
  onFind,
  onCreate,
}: {
  pack: PackShell;
  showDirection: boolean;
  showRaceText: boolean;
  /** Which room button waits on the server; null when all are ready. */
  busy: "find" | "create" | "join" | null;
  onFind: () => void;
  onCreate: () => void;
}) {
  const t = useTranslations();
  const settings = useSettings();

  return (
    <View accessibilityLabel={t("versus.createTitle")} style={styles.panel}>
      <Text style={styles.label}>{t("difficulty.label").toUpperCase()}</Text>
      <ToggleRow
        onBoard
        label={t("difficulty.label")}
        options={DIFFICULTIES.map((d) => ({
          value: d,
          label: t(`difficulty.names.${d}`),
        }))}
        value={settings.difficulty}
        onChange={settings.setDifficulty}
      />
      {showRaceText && (
        <ToggleRow
          onBoard
          label={t("versus.text")}
          options={RACE_TEXTS.map((text) => ({
            value: text,
            label: t(`race.texts.${text}`),
          }))}
          value={settings.raceText}
          onChange={settings.setRaceText}
        />
      )}
      {showDirection && (
        <DirectionSwitch
          onBoard
          pack={pack}
          value={settings.direction}
          onChange={settings.setDirection}
        />
      )}
      <PixelButton
        label={busy === "find" ? t("versus.working") : t("versus.findButton")}
        disabled={busy != null}
        onPress={onFind}
        style={styles.go}
      />
      <PixelButton
        label={
          busy === "create" ? t("versus.working") : t("versus.createButton")
        }
        disabled={busy != null}
        onPress={onCreate}
        style={styles.go}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  panel: {
    gap: 10,
    paddingTop: 14,
    paddingHorizontal: 14,
    paddingBottom: 16,
    marginRight: 8,
    backgroundColor: colors.board,
    borderWidth: BORDER,
    borderColor: colors.rival,
    boxShadow: pixelShadow(8, colors.rival),
  },
  label: {
    fontFamily: fonts.pixelBold,
    fontSize: 12,
    letterSpacing: 3,
    color: colors.ink,
  },
  go: { minHeight: 52, marginTop: 6 },
});
