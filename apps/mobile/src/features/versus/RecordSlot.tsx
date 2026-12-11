import type { VersusRecord } from "@fluency-arcade/core/features/versus/versusRecord";
import { dateText } from "@fluency-arcade/core/lib/dayText";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import { useLocale, useTranslations } from "use-intl";

import { PixelButton } from "@/components/ui/PixelButton";
import { BORDER, colors, fonts } from "@/theme/theme";

import { RecordModal } from "./RecordModal";
import { versusRecordQuery } from "./versusRecordQuery";

/** Latest matches the slot lists: the web's phone width shows two. */
const RECENT_SHOWN = 2;

/**
 * The rating in the current pack, then won and lost once there is a match,
 * and drawn once there is a draw (as the full record shows it).
 */
function Tally({ record }: { record: VersusRecord }) {
  const t = useTranslations();

  return (
    <Text style={styles.tally}>
      {t("versusArea.rating", { n: record.rating })}
      {record.played > 0 && (
        <>
          {" · "}
          <Text style={styles.won}>
            {t("versusArea.wins", { n: record.won })}
          </Text>
          {" · "}
          <Text style={styles.lost}>
            {t("versusArea.losses", { n: record.lost })}
          </Text>
          {record.drawn > 0 && (
            <>
              {" · "}
              <Text style={styles.drawn}>
                {t("versusArea.draws", { n: record.drawn })}
              </Text>
            </>
          )}
        </>
      )}
    </Text>
  );
}

/**
 * The account's versus record in short, as the web's VERSUS RECORD slot at
 * phone width: the rating, won, lost and drawn, and the latest matches. FULL
 * RECORD opens the whole record. While it loads, the tally's line is held
 * empty, so nothing jumps.
 */
export function RecordSlot({ packId }: { packId: string }) {
  const t = useTranslations();
  const lang = useLocale();
  const { data, isError } = useQuery(versusRecordQuery(packId));
  const [open, setOpen] = useState(false);
  const played = data && data.played > 0 ? data : null;

  return (
    <View accessibilityLabel={t("versusRecord.title")} style={styles.slot}>
      <Text accessibilityRole="header" style={styles.title}>
        {t("versusRecord.title")}
      </Text>
      {data ? <Tally record={data} /> : <Text style={styles.tally}> </Text>}
      {isError && !data && (
        <Text accessibilityRole="alert" style={styles.body}>
          {t("versusArea.recordFailed")}
        </Text>
      )}
      {data && !played && (
        <Text style={styles.body}>{t("versusRecord.empty")}</Text>
      )}
      {played?.recent.slice(0, RECENT_SHOWN).map((m, i) => (
        // Fixed while shown, so the index is a stable key.
        <View key={i} style={styles.match}>
          <Text
            style={[
              styles.result,
              m.won ? styles.won : m.drawn ? styles.drawn : styles.lost,
            ]}
          >
            {m.won
              ? t("versusRecord.won")
              : m.drawn
                ? t("versusRecord.draw")
                : t("versusRecord.lost")}
          </Text>
          <Text numberOfLines={1} style={styles.rival}>
            {t("versusArea.versusRival", {
              name: (m.rival ?? t("versus.guest")).toUpperCase(),
            })}
          </Text>
          <Text style={styles.when}>{dateText(m.endedAt, lang, t)}</Text>
        </View>
      ))}
      {played && (
        <PixelButton
          variant="quiet"
          label={t("versusArea.fullRecord")}
          onPress={() => setOpen(true)}
          style={styles.full}
        />
      )}
      {open && played && (
        <RecordModal record={played} onClose={() => setOpen(false)} />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  // The web's dark panel: #332c4e under a muted border.
  slot: {
    gap: 10,
    paddingVertical: 14,
    paddingHorizontal: 16,
    marginRight: 8,
    backgroundColor: colors.tile,
    borderWidth: BORDER,
    borderColor: colors.muted,
  },
  title: {
    fontFamily: fonts.pixelBold,
    fontSize: 18,
    letterSpacing: 1,
    color: colors.board,
  },
  tally: {
    fontFamily: fonts.pixel,
    fontSize: 16,
    letterSpacing: 1,
    color: colors.board,
  },
  won: { color: colors.player },
  lost: { color: colors.recordLost },
  drawn: { color: colors.line },
  body: { fontFamily: fonts.words, fontSize: 15, color: colors.line },
  match: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingVertical: 4,
    paddingHorizontal: 10,
    borderWidth: 3,
    borderColor: colors.recordEdge,
  },
  result: {
    minWidth: 54,
    fontFamily: fonts.pixelBold,
    fontSize: 15,
    letterSpacing: 1,
  },
  rival: {
    flexShrink: 1,
    fontFamily: fonts.pixel,
    fontSize: 16,
    letterSpacing: 1,
    color: colors.board,
  },
  when: {
    marginLeft: "auto",
    fontFamily: fonts.pixel,
    fontSize: 15,
    letterSpacing: 1,
    color: colors.line,
  },
  full: { alignSelf: "flex-start", minHeight: 44 },
});
