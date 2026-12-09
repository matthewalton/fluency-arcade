import { useRouter } from "expo-router";
import { StyleSheet, Text, View } from "react-native";
import { useTranslations } from "use-intl";

import { PixelButton } from "@/components/ui/PixelButton";
import { SoundButton } from "@/features/sound/SoundButton";
import { goBack } from "@/lib/goBack";
import { BORDER, colors, fonts, pixelShadow } from "@/theme/theme";

/**
 * An area's top: BACK and the sound button, then the area's title on a strip
 * in its colour (`strip`), with its shadow (`shadow`, black by default), on
 * its own row. BACK goes to the screen the player came from, or to `back`
 * (the hub by default) when the app opened straight onto this one.
 */
export function AreaHeader({
  title,
  strip,
  shadow = colors.shadow,
  back = "/",
}: {
  title: string;
  strip: string;
  shadow?: string;
  back?: "/" | "/single-player" | "/multiplayer" | "/versus";
}) {
  const t = useTranslations();
  const router = useRouter();

  return (
    <>
      <View style={styles.bar}>
        <PixelButton
          variant="quiet"
          label="<"
          accessibilityLabel={t("nav.backAria")}
          onPress={() => goBack(router, back)}
          style={styles.back}
        />
        <SoundButton />
      </View>
      <Text
        accessibilityRole="header"
        style={[
          styles.title,
          {
            backgroundColor: strip,
            borderColor: strip,
            boxShadow: pixelShadow(6, shadow),
          },
        ]}
      >
        {title}
      </Text>
    </>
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
  title: {
    marginTop: 14,
    // Room for the strip's shadow.
    marginRight: 8,
    paddingVertical: 8,
    fontFamily: fonts.pixelBold,
    fontSize: 18,
    letterSpacing: 5,
    color: colors.ink,
    textAlign: "center",
    borderWidth: BORDER,
  },
});
