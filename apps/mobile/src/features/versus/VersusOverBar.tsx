import { rematchLine } from "@fluency-arcade/core/features/versus/rematchLine";
import { seatName } from "@fluency-arcade/core/features/versus/seatName";
import {
  otherSeat,
  type RoomSnapshot,
  type Seat,
} from "@fluency-arcade/core/features/versus/versus";
import { useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import { useTranslations } from "use-intl";

import { PixelButton } from "@/components/ui/PixelButton";
import { BORDER, colors, fonts } from "@/theme/theme";

/**
 * The answer bar at game over, as the web's: REMATCH, which needs both
 * players. Once the rival asks, their ask shows beside it; once you have, it
 * waits for them. If the rival leaves, BACK TO MENU takes REMATCH's line.
 * PLAYER 2 is told when PLAYER 1 changed the settings, which cancels any
 * REMATCH press.
 */
export function VersusOverBar({
  snapshot,
  seat,
  rematch,
  changed,
  onMenu,
}: {
  snapshot: RoomSnapshot;
  seat: Seat;
  rematch: () => Promise<void>;
  changed: "game" | "settings" | null;
  /** Leaves the room for the hub. */
  onMenu: () => void;
}) {
  const t = useTranslations();
  const rival = otherSeat(seat);
  const rivalGone = snapshot.left.includes(rival);
  const asked = snapshot.rematch.includes(seat);
  const [sending, setSending] = useState(false);
  const ask = rematchLine({
    asked,
    rivalAsked: snapshot.rematch.includes(rival),
    changed: seat === "p2" ? changed : null,
  });

  const press = async () => {
    setSending(true);
    // `rematch` refreshes the room itself on a failed send; this only frees the button.
    await rematch();
    setSending(false);
  };

  return (
    <View style={styles.bar}>
      {rivalGone ? (
        <PixelButton label={t("versus.backToMenu")} onPress={onMenu} />
      ) : (
        <Text
          accessibilityLiveRegion="polite"
          style={ask ? styles.ask : styles.note}
        >
          {ask
            ? t(ask, { rival: seatName(snapshot, rival, t) })
            : t(
                snapshot.played.minigame === "typing-race"
                  ? "versus.rematchNoteRace"
                  : "versus.rematchNote",
              )}
        </Text>
      )}
      <PixelButton
        label={rivalGone ? t("versus.rivalLeft") : t("versus.rematch")}
        disabled={rivalGone || asked || sending}
        onPress={() => void press()}
        style={styles.rematch}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    gap: 10,
    paddingHorizontal: 16,
    paddingTop: 14,
    paddingBottom: 16,
    backgroundColor: colors.strip,
    borderTopWidth: BORDER,
    borderColor: colors.ink,
  },
  note: {
    fontFamily: fonts.words,
    fontSize: 16,
    color: colors.softInk,
    textAlign: "center",
  },
  ask: {
    fontFamily: fonts.pixelBold,
    fontSize: 15,
    letterSpacing: 1,
    color: colors.ink,
    textAlign: "center",
  },
  rematch: { minHeight: 52 },
});
