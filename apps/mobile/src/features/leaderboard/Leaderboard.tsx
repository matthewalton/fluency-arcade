import { GAUNTLET_MODES } from "@fluency-arcade/core/config/game";
import type { GauntletMode } from "@fluency-arcade/core/features/gauntlet/gauntlet";
import type { Period } from "@fluency-arcade/core/features/leaderboard/leaderboard";
import { langText } from "@fluency-arcade/core/game/types";
import { getPackShell } from "@fluency-arcade/core/packs/index";
import { useQuery } from "@tanstack/react-query";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useState } from "react";
import { ScrollView, StyleSheet, Text, View } from "react-native";
import { useTranslations } from "use-intl";

import { Screen } from "@/components/Screen";
import { PixelButton } from "@/components/ui/PixelButton";
import { ToggleRow } from "@/components/ui/ToggleRow";
import { leaderboardsQuery } from "@/features/gauntlet/gauntletReads";
import { SoundButton } from "@/features/sound/SoundButton";
import { goBack } from "@/lib/goBack";
import { useClock } from "@/lib/useClock";
import { BORDER, colors, fonts, pixelShadow } from "@/theme/theme";

import { LeaderboardBoard } from "./LeaderboardBoard";
import { PeriodTabs } from "./PeriodTabs";

/**
 * The Gauntlet leaderboards as the web shows them on a phone (round 39,
 * option C): BACK and the title strip, the NORMAL / ULTRA switch (in the
 * route, so BACK and a reopen keep it), then one board with THIS WEEK and
 * ALL TIME as two tabs, and PLAY GAUNTLET under it. All four boards come in
 * one read, so switching mode or tab shows them at once.
 */
export function Leaderboard({ packId }: { packId: string }) {
  const t = useTranslations();
  const router = useRouter();
  const params = useLocalSearchParams<{ mode?: string }>();
  const mode: GauntletMode = params.mode === "ultra" ? "ultra" : "normal";
  const [period, setPeriod] = useState<Period>("week");
  const { data, dataUpdatedAt } = useQuery(leaderboardsQuery(packId));
  const deviceNow = useClock();
  // The server's clock, moved on by the time since it was read: the week resets when the server says so. The device's clock until it is read (and offline).
  const now = data ? data.now + (deviceNow - dataUpdatedAt) : deviceNow;
  const target = getPackShell(packId).meta.target;
  // The Gauntlet opens on top of the minigames page, whichever way the board was reached.
  const playGauntlet = () => {
    router.dismissTo("/play");
    router.push("/gauntlet");
  };

  return (
    <Screen>
      <View style={styles.bar}>
        <PixelButton
          variant="quiet"
          label="<"
          accessibilityLabel={t("nav.backAria")}
          onPress={() => goBack(router, "/play")}
          style={styles.back}
        />
        <SoundButton />
      </View>
      <Text accessibilityRole="header" style={styles.title}>
        {t("nav.leaderboard")}
      </Text>
      <ScrollView style={styles.scroll} contentContainerStyle={styles.content}>
        <ToggleRow
          label={t("gauntlet.modeLabel")}
          options={GAUNTLET_MODES.map((m) => ({
            value: m,
            label: t(`gauntlet.modes.${m}`),
          }))}
          value={mode}
          onChange={(m) => router.setParams({ mode: m })}
        />
        <View style={styles.boards}>
          <PeriodTabs value={period} onChange={setPeriod} now={now} />
          <LeaderboardBoard
            board={data?.boards[mode][period]}
            language={langText(target, target.nativeName)}
            onPlay={playGauntlet}
          />
        </View>
        <PixelButton
          label={t("leaderboard.play")}
          onPress={playGauntlet}
          style={styles.play}
          labelStyle={styles.playLabel}
        />
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  bar: {
    flexDirection: "row",
    justifyContent: "space-between",
    // In line with the title strip's right edge, clear of its shadow.
    marginRight: 8,
  },
  back: { minWidth: 44, paddingHorizontal: 12 },
  // The area's title on a lilac strip, as the web's leaderboard top bar.
  title: {
    marginTop: 14,
    marginRight: 8,
    paddingVertical: 8,
    fontFamily: fonts.pixelBold,
    fontSize: 18,
    letterSpacing: 5,
    color: colors.ink,
    textAlign: "center",
    backgroundColor: colors.line,
    borderWidth: BORDER,
    borderColor: colors.line,
    boxShadow: pixelShadow(6),
  },
  // Clear of the title strip's shadow; it scrolls on a short phone.
  scroll: { marginTop: 12 },
  content: {
    flexGrow: 1,
    gap: 16,
    paddingTop: 8,
    paddingRight: 8,
    paddingBottom: 8,
  },
  // The one board: its frame holds the tabs and the chosen period's board.
  boards: {
    backgroundColor: colors.board,
    borderWidth: BORDER,
    borderColor: colors.line,
    boxShadow: pixelShadow(8, colors.line),
  },
  // At the end, under the board, as the web's on a phone.
  play: { alignSelf: "flex-end", minHeight: 52, marginTop: "auto" },
  playLabel: { fontSize: 16, letterSpacing: 3 },
});
