import { RULES } from "@fluency-arcade/core/config/game";
import { seatName } from "@fluency-arcade/core/features/versus/seatName";
import {
  otherSeat,
  type RoomSnapshot,
  type Seat,
} from "@fluency-arcade/core/features/versus/versus";
import { StyleSheet, Text, View } from "react-native";
import { useTranslations } from "use-intl";

import { HeartRow } from "@/components/ui/HeartRow";
import { useBlink } from "@/lib/useBlink";
import { BORDER, colors, fonts, pixelShadow } from "@/theme/theme";

/** The two player cards: you, and the rival's once they join (an empty, blinking card until then). */
export function FaceOff({
  snapshot,
  seat,
}: {
  snapshot: RoomSnapshot;
  seat: Seat;
}) {
  const t = useTranslations();
  const rival = otherSeat(seat);
  const joined = snapshot.players[rival] != null;
  const seatNumber = (s: Seat) => t("versus.player", { n: s === "p1" ? 1 : 2 });
  const rivalName = seatName(snapshot, rival, t);
  const blinkOn = useBlink(!joined);

  return (
    <View style={styles.faceOff}>
      <View
        accessible
        accessibilityLabel={`${seatNumber(seat)}. ${t("you")}. ${t("versus.ready")}`}
        style={[styles.card, styles.you]}
      >
        <Text style={styles.seat}>{seatNumber(seat)}</Text>
        <Text numberOfLines={1} style={styles.name}>
          {t("you")}
        </Text>
        <HeartRow
          count={RULES.startHearts}
          max={RULES.startHearts}
          label={t("heartsAria", {
            who: t("you"),
            n: RULES.startHearts,
            max: RULES.startHearts,
          })}
        />
        <Text style={styles.state}>{t("versus.ready")}</Text>
      </View>
      <Text style={styles.vs} accessibilityElementsHidden>
        {t("versus.vs")}
      </Text>
      {joined ? (
        <View
          accessible
          accessibilityLabel={`${seatNumber(rival)}. ${rivalName}. ${t("versus.joined")}`}
          style={[styles.card, styles.rival]}
        >
          <Text style={[styles.seat, styles.ink]}>{seatNumber(rival)}</Text>
          <Text numberOfLines={1} style={[styles.name, styles.ink]}>
            {rivalName}
          </Text>
          <HeartRow
            count={RULES.startHearts}
            max={RULES.startHearts}
            color={colors.rival}
            label={t("heartsAria", {
              who: rivalName,
              n: RULES.startHearts,
              max: RULES.startHearts,
            })}
          />
          <Text style={[styles.state, styles.ink]}>{t("versus.joined")}</Text>
        </View>
      ) : (
        <View
          accessible
          accessibilityLabel={`${seatNumber(rival)}. ${t("versus.waiting")}`}
          style={[styles.card, styles.empty]}
        >
          <Text style={[styles.seat, styles.dim]}>{seatNumber(rival)}</Text>
          <Text
            style={[styles.name, styles.emptyName, !blinkOn && styles.hidden]}
          >
            {t("versus.waiting")}
          </Text>
          <View style={styles.hidden}>
            <HeartRow count={0} max={RULES.startHearts} label="" />
          </View>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  faceOff: { gap: 8, marginRight: 8 },
  card: {
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    height: 160,
    paddingHorizontal: 14,
    borderWidth: BORDER,
  },
  you: { borderColor: colors.player, boxShadow: pixelShadow(8, colors.player) },
  rival: {
    backgroundColor: colors.board,
    borderColor: colors.rival,
    boxShadow: pixelShadow(8, colors.rival),
  },
  empty: { borderColor: colors.muted, borderStyle: "dashed" },
  seat: {
    fontFamily: fonts.pixelBold,
    fontSize: 14,
    letterSpacing: 3,
    color: colors.board,
  },
  name: {
    maxWidth: "100%",
    fontFamily: fonts.pixelBold,
    fontSize: 34,
    letterSpacing: 3,
    color: colors.board,
  },
  emptyName: { fontSize: 26, color: colors.line },
  state: {
    fontFamily: fonts.pixel,
    fontSize: 14,
    letterSpacing: 2,
    color: colors.board,
  },
  ink: { color: colors.ink },
  dim: { color: colors.line },
  hidden: { opacity: 0 },
  vs: {
    alignSelf: "center",
    fontFamily: fonts.pixelBold,
    fontSize: 36,
    letterSpacing: 4,
    color: colors.accent,
  },
});
