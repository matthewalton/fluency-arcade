import { StyleSheet, Text, View } from "react-native";
import { useTranslations } from "use-intl";

import { AreaHeader } from "@/components/AreaHeader";
import { PixelButton } from "@/components/ui/PixelButton";
import { colors, fonts } from "@/theme/theme";

import { useRoomActions } from "./useRoomActions";
import type { SearchSettings } from "./useVersusRoom";

/** An open room nobody joined has expired, as the web's: "Nobody turned up", SEARCH AGAIN with the same settings, and BACK to the Versus page. */
export function SearchExpired({ search }: { search: SearchSettings }) {
  const t = useTranslations();
  const { busy, error, find } = useRoomActions(search, true);

  return (
    <>
      <AreaHeader title={t("nav.versus")} strip={colors.rival} back="/versus" />
      <View accessibilityRole="alert" style={styles.message}>
        <Text style={styles.title}>{t("versus.nobodyCame")}</Text>
        <Text style={styles.body}>{t("versus.nobodyCameBody")}</Text>
        <PixelButton
          label={
            busy === "find" ? t("versus.working") : t("versus.searchAgain")
          }
          disabled={busy != null}
          onPress={() => void find()}
          style={styles.again}
        />
        {error != null && <Text style={styles.body}>{error}</Text>}
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  message: { flex: 1, alignItems: "center", justifyContent: "center", gap: 12 },
  title: {
    fontFamily: fonts.pixelBold,
    fontSize: 24,
    letterSpacing: 2,
    color: colors.board,
    textAlign: "center",
  },
  body: {
    fontFamily: fonts.words,
    fontSize: 17,
    lineHeight: 24,
    color: colors.line,
    textAlign: "center",
  },
  again: { alignSelf: "stretch", minHeight: 52, marginTop: 8, marginRight: 8 },
});
