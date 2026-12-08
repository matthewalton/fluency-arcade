import { useRouter } from "expo-router";
import { StyleSheet, Text, View } from "react-native";
import { useTranslations } from "use-intl";

import { PixelButton } from "@/components/ui/PixelButton";
import { SoundButton } from "@/features/sound/SoundButton";
import { BORDER, colors, fonts, pixelShadow } from "@/theme/theme";

/**
 * An area's top: BACK and the sound button, then the area's title on a strip
 * in its colour (`strip`), with its shadow (`shadow`, black by default), on
 * its own row. BACK goes to `back`, the hub by default, after `onBack`.
 */
export function AreaHeader({
  title,
  strip,
  shadow = colors.shadow,
  back = "/",
  onBack,
}: {
  title: string;
  strip: string;
  shadow?: string;
  back?: "/" | "/single-player" | "/multiplayer" | "/versus";
  onBack?: () => void;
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
          onPress={() => {
            onBack?.();
            router.dismissTo(back);
          }}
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
