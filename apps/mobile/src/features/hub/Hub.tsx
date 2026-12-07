import { GAME_NAME } from "@fluency-arcade/core/config/game";
import { getPackShell } from "@fluency-arcade/core/packs/index";
import { useRouter } from "expo-router";
import {
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useTranslations } from "use-intl";

import { Screen } from "@/components/Screen";
import { PixelArt } from "@/components/ui/PixelArt";
import { AccountRow } from "@/features/account/AccountRow";
import { PackFlag } from "@/features/language/PackFlag";
import { BORDER, colors, fonts, pixelShadow } from "@/theme/theme";

import logoBar from "../../../assets/brand/logoBar.png";

/** The SINGLE PLAYER card's 8 × 8 play arrow, the web app's. */
const PLAY_ROWS = [
  "1000",
  "1100",
  "1110",
  "1111",
  "1111",
  "1110",
  "1100",
  "1000",
] as const;

/** A card's 3 × 5 chevron: it opens an area. */
const CHEVRON_ROWS = ["100", "010", "001", "010", "100"] as const;

/**
 * The hub: the game's name, the chosen language (which opens the language
 * step), the account entry, and a card per area the app has, so far SINGLE
 * PLAYER. It starts no duel itself.
 */
export function Hub({ packId }: { packId: string }) {
  const t = useTranslations();
  const router = useRouter();
  const { target, flag } = getPackShell(packId).meta;

  return (
    <Screen>
      <View style={styles.topBar}>
        <Image
          source={logoBar}
          accessibilityRole="header"
          accessibilityLabel={GAME_NAME}
          style={styles.logo}
        />
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`${target.name}. ${t("nav.languagePageTitle")}`}
          onPress={() => router.push("/language")}
          style={styles.language}
        >
          <PackFlag flag={flag} width={36} />
          <Text
            accessibilityLanguage={target.code}
            numberOfLines={1}
            style={[styles.languageName, { writingDirection: target.dir }]}
          >
            {target.nativeName}
          </Text>
        </Pressable>
      </View>
      <AccountRow />
      <ScrollView contentContainerStyle={styles.content}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`${t("nav.single")}. ${t("nav.singleLine")}`}
          onPress={() => router.push("/play")}
          style={({ pressed }) => [styles.card, pressed && styles.pressed]}
        >
          <PixelArt rows={PLAY_ROWS} px={6} color={colors.ink} />
          <View style={styles.cardText}>
            <Text style={styles.cardName}>{t("nav.single")}</Text>
            <Text style={styles.cardLine}>{t("nav.singleLine")}</Text>
          </View>
          <PixelArt rows={CHEVRON_ROWS} px={4} color={colors.ink} />
        </Pressable>
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  topBar: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
  },
  // The logo's art is 90 × 32 pixels, drawn at 2 points each.
  logo: { width: 180, height: 64 },
  language: {
    flexShrink: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    minHeight: 44,
    paddingHorizontal: 8,
    borderWidth: BORDER,
    borderColor: colors.line,
  },
  languageName: {
    flexShrink: 1,
    fontFamily: fonts.words,
    fontSize: 17,
    color: colors.board,
  },
  content: { gap: 22, paddingTop: 22, paddingRight: 8, paddingBottom: 16 },
  // SINGLE PLAYER is the light card, edged in gold.
  card: {
    flexDirection: "row",
    alignItems: "center",
    gap: 18,
    minHeight: 104,
    paddingHorizontal: 20,
    paddingVertical: 18,
    backgroundColor: colors.board,
    borderWidth: BORDER,
    borderColor: colors.accent,
    boxShadow: pixelShadow(8, colors.accent),
  },
  // Pressed in: the card moves onto its shadow.
  pressed: { transform: [{ translateX: 2 }, { translateY: 2 }] },
  cardText: { flex: 1, gap: 6 },
  cardName: {
    fontFamily: fonts.pixelBold,
    fontSize: 22,
    letterSpacing: 4,
    color: colors.ink,
  },
  cardLine: { fontFamily: fonts.words, fontSize: 16, color: colors.ink },
});
