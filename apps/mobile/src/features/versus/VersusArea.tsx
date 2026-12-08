import type { LanguagePack, PackShell } from "@fluency-arcade/core/packs/types";
import { ScrollView, StyleSheet, Text } from "react-native";
import { useTranslations } from "use-intl";

import { AreaHeader } from "@/components/AreaHeader";
import { Screen } from "@/components/Screen";
import { useSettings } from "@/features/settings/SettingsProvider";
import { colors, fonts } from "@/theme/theme";

import { GameGrid } from "./GameGrid";
import { JoinStrip } from "./JoinStrip";
import { RecordSlot } from "./RecordSlot";
import { RoomPanel } from "./RoomPanel";
import { useRoomActions } from "./useRoomActions";
import { useVersusPick } from "./useVersusPick";

/**
 * The Versus page (round 37, VsPickD*, at phone width): the game grid, the
 * settings panel that makes a room with the game, difficulty and direction
 * picked, or RANDOM with the games ticked on the grid (FIND OPPONENT or
 * CREATE ROOM), JOIN by code, and the account's VERSUS RECORD.
 * `content` is the pack's words and gaps, null while they load: every game
 * shows as dealable until then.
 */
export function VersusArea({
  pack,
  content,
}: {
  pack: PackShell;
  content: LanguagePack | null;
}) {
  const t = useTranslations();
  const { direction, difficulty, raceText } = useSettings();
  const { game, random, ticked, dealable, plays, pick, tick } = useVersusPick(
    pack,
    content,
    { direction, difficulty, raceText },
  );
  const room = useRoomActions({
    packId: pack.meta.id,
    // RANDOM's game is drawn by the server; Word Strike stands in for it here.
    minigame: random ? "word-strike" : game,
    random: random ? ticked : null,
    direction,
    difficulty,
    raceText,
  });

  return (
    <Screen>
      <AreaHeader
        title={t("nav.versus")}
        strip={colors.rival}
        back="/multiplayer"
      />
      <ScrollView
        keyboardShouldPersistTaps="handled"
        style={styles.scroll}
        contentContainerStyle={styles.content}
      >
        <Text accessibilityRole="header" style={styles.label}>
          {t("versus.game")}
        </Text>
        <GameGrid
          value={random ? "random" : game}
          ticked={ticked}
          dealable={dealable}
          onPick={pick}
          onTick={tick}
        />
        <RoomPanel
          pack={pack}
          showDirection={plays("word-strike")}
          showRaceText={plays("typing-race")}
          busy={room.busy}
          onFind={() => void room.find()}
          onCreate={() => void room.create()}
        />
        <JoinStrip
          busy={room.busy != null}
          onJoin={(code) => void room.join(code)}
          onEdit={room.clearError}
        />
        {room.error != null && (
          <Text accessibilityRole="alert" style={styles.error}>
            {room.error}
          </Text>
        )}
        <RecordSlot packId={pack.meta.id} />
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  scroll: { marginTop: 12 },
  content: { gap: 16, paddingTop: 8, paddingBottom: 24 },
  label: {
    fontFamily: fonts.pixelBold,
    fontSize: 14,
    letterSpacing: 2,
    color: colors.line,
  },
  error: { fontFamily: fonts.words, fontSize: 16, color: colors.rival },
});
