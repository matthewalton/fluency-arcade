import { StyleSheet, Text, View } from "react-native";
import { useTranslations } from "use-intl";

import { AreaHeader } from "@/components/AreaHeader";
import { colors, fonts } from "@/theme/theme";

/** A room that can't be opened (with what to do about it), or one still loading (`quiet`). */
export function RoomMessage({
  title,
  body,
  quiet = false,
}: {
  title: string;
  body?: string;
  quiet?: boolean;
}) {
  const t = useTranslations();

  return (
    <>
      <AreaHeader title={t("nav.versus")} strip={colors.rival} back="/versus" />
      <View
        accessibilityRole={quiet ? undefined : "alert"}
        style={styles.message}
      >
        <Text style={quiet ? styles.quiet : styles.title}>{title}</Text>
        {!quiet && (
          <Text style={styles.body}>{body ?? t("versus.errorBody")}</Text>
        )}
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
  quiet: {
    fontFamily: fonts.pixelBold,
    fontSize: 20,
    letterSpacing: 3,
    color: colors.line,
  },
  body: {
    fontFamily: fonts.words,
    fontSize: 17,
    lineHeight: 24,
    color: colors.line,
    textAlign: "center",
  },
});
