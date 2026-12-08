import { StyleSheet, Text, View } from "react-native";
import { useTranslations } from "use-intl";

import { PixelButton } from "@/components/ui/PixelButton";
import { colors, fonts } from "@/theme/theme";

import { BookArt } from "./BookArt";

/** The book, a title and a line in place of the list, with its one action under them. */
export function Message({
  title,
  text,
  action,
}: {
  title: string;
  text: string;
  action?: { label: string; onPress: () => void };
}) {
  return (
    <View style={styles.message}>
      <BookArt px={6} color={colors.ink} />
      <Text accessibilityRole="header" style={styles.title}>
        {title}
      </Text>
      <Text style={styles.text}>{text}</Text>
      {action && (
        <PixelButton
          variant="quiet"
          label={action.label}
          onPress={action.onPress}
          style={styles.plain}
          labelStyle={styles.plainLabel}
        />
      )}
    </View>
  );
}

/** No words yet, under FOCUS TODAY, whose PLAY opens Single player. */
export function Empty() {
  const t = useTranslations();

  return (
    <Message title={t("wordbook.emptyTitle")} text={t("wordbook.emptyBody")} />
  );
}

/** The Wordbook didn't load (offline, say): TRY AGAIN reads it again. */
export function LoadFailed({ onRetry }: { onRetry: () => void }) {
  const t = useTranslations();

  return (
    <View accessibilityRole="alert" style={styles.message}>
      <Text style={styles.text}>{t("wordbook.loadFailed")}</Text>
      <PixelButton
        variant="quiet"
        label={t("wordbook.retry")}
        onPress={onRetry}
        style={styles.plain}
        labelStyle={styles.plainLabel}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  message: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: 18,
    paddingHorizontal: 24,
    paddingVertical: 40,
  },
  title: {
    fontFamily: fonts.pixelBold,
    fontSize: 26,
    letterSpacing: 2,
    color: colors.ink,
    textAlign: "center",
  },
  text: {
    fontFamily: fonts.words,
    fontSize: 16,
    lineHeight: 22,
    color: colors.softInk,
    textAlign: "center",
  },
  plain: { borderColor: colors.ink },
  plainLabel: { color: colors.ink },
});
