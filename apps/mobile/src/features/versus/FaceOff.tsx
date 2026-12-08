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

/** A seated player's card: theirs in their colour, on the board's white as on the web. */
function SeatCard({
  seatLabel,
  name,
  state,
  rival,
}: {
  seatLabel: string;
  name: string;
  state: string;
  rival: boolean;
}) {
  const t = useTranslations();
  const ink = rival ? styles.rivalInk : styles.youInk;

  return (
    <View
      accessible
      accessibilityLabel={`${seatLabel}. ${name}. ${state}`}
      style={[styles.card, rival ? styles.rival : styles.you]}
    >
      <Text style={[styles.seat, ink]}>{seatLabel}</Text>
      <Text numberOfLines={1} style={styles.name}>
        {name}
      </Text>
      <HeartRow
        count={RULES.startHearts}
        max={RULES.startHearts}
        color={rival ? colors.rival : colors.player}
        label={t("heartsAria", {
          who: name,
          n: RULES.startHearts,
          max: RULES.startHearts,
        })}
      />
      <Text style={[styles.state, ink]}>{state}</Text>
    </View>
  );
}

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
  const blinkOn = useBlink(!joined);

  return (
    <View style={styles.faceOff}>
      <SeatCard
        seatLabel={seatNumber(seat)}
        name={t("you")}
        state={t("versus.ready")}
        rival={false}
      />
      <Text style={styles.vs} accessibilityElementsHidden>
        {t("versus.vs")}
      </Text>
      {joined ? (
        <SeatCard
          seatLabel={seatNumber(rival)}
          name={seatName(snapshot, rival, t)}
          state={t("versus.joined")}
          rival
        />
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
  // Both seated cards are the board's white, as on the web.
  you: {
    backgroundColor: colors.board,
    borderColor: colors.player,
    boxShadow: pixelShadow(8, colors.player),
  },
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
    color: colors.ink,
  },
  name: {
    maxWidth: "100%",
    fontFamily: fonts.pixelBold,
    fontSize: 34,
    letterSpacing: 3,
    color: colors.ink,
  },
  emptyName: { fontSize: 26, color: colors.line },
  state: {
    fontFamily: fonts.pixel,
    fontSize: 14,
    letterSpacing: 2,
    color: colors.ink,
  },
  youInk: { color: colors.playerInk },
  rivalInk: { color: colors.rivalInk },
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
