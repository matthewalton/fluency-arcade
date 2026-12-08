import {
  otherSeat,
  type RoomSnapshot,
  type Seat,
} from "@fluency-arcade/core/features/versus/versus";
import type { PackShell } from "@fluency-arcade/core/packs/types";
import { useRouter } from "expo-router";
import { useEffect, useRef } from "react";
import { ScrollView, StyleSheet, Text } from "react-native";
import { useTranslations } from "use-intl";

import { AreaHeader } from "@/components/AreaHeader";
import { usePlaySound } from "@/features/sound/usePlaySound";
import { colors, fonts } from "@/theme/theme";

import { FaceOff } from "./FaceOff";
import { RoomCodeRow } from "./RoomCodeRow";
import { RoomSettingsLine } from "./RoomSettingsLine";
import { SearchingRow } from "./SearchingRow";

/**
 * The waiting room: two player cards face off; the code and SHARE wait
 * under them until the friend joins (in an open room, FINDING AN OPPONENT…
 * and CANCEL instead), then GET READY, over the room's settings. BACK
 * leaves the room.
 */
export function VersusWaiting({
  snapshot,
  seat,
  pack,
  onLeave,
}: {
  snapshot: RoomSnapshot;
  seat: Seat;
  pack: PackShell;
  onLeave: () => void;
}) {
  const t = useTranslations();
  const playSound = usePlaySound();
  const router = useRouter();
  const joined = snapshot.players[otherSeat(seat)] != null;
  // The doorbell when the empty card fills; arriving to a room the rival is already in is silent.
  const wasJoined = useRef(joined);

  useEffect(() => {
    if (joined && !wasJoined.current) {
      playSound("rivalJoined");
    }

    wasJoined.current = joined;
  }, [joined, playSound]);

  return (
    <>
      <AreaHeader
        title={t("nav.versus")}
        strip={colors.rival}
        back="/versus"
        onBack={onLeave}
      />
      <ScrollView contentContainerStyle={styles.room}>
        <FaceOff snapshot={snapshot} seat={seat} />
        {joined ? (
          <Text accessibilityRole="alert" style={styles.getReady}>
            {t("versus.getReady")}
          </Text>
        ) : snapshot.open ? (
          <SearchingRow
            onCancel={() => {
              onLeave();
              router.dismissTo("/versus");
            }}
          />
        ) : (
          <RoomCodeRow code={snapshot.code} />
        )}
        <RoomSettingsLine settings={snapshot} pack={pack} />
      </ScrollView>
    </>
  );
}

const styles = StyleSheet.create({
  room: { flexGrow: 1, justifyContent: "center", gap: 16, paddingVertical: 16 },
  getReady: {
    alignSelf: "center",
    fontFamily: fonts.pixelBold,
    fontSize: 26,
    letterSpacing: 4,
    color: colors.accent,
  },
});
