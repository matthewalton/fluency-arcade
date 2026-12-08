import { GAME_NAME } from "@fluency-arcade/core/config/game";
import { useRouter } from "expo-router";
import { Image, ScrollView, StyleSheet, View } from "react-native";
import { useTranslations } from "use-intl";

import { Screen } from "@/components/Screen";
import { PixelArt } from "@/components/ui/PixelArt";
import { AccountCorner } from "@/features/account/AccountCorner";
import { useSignedIn } from "@/features/account/authClient";
import { DailyCard } from "@/features/daily/DailyCard";
import { MultiplayerCard } from "@/features/multiplayer/MultiplayerCard";
import { WordbookCard } from "@/features/wordbook/WordbookCard";
import { colors } from "@/theme/theme";

import logoBar from "../../../assets/brand/logoBar.png";
import { HubCard } from "./HubCard";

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

/**
 * The hub: the game's name, the corner's account menu (round 54, option B:
 * sound, the language step and the account), and a card per area the app has: SINGLE PLAYER,
 * MULTIPLAYER (muted for a guest), DAILY for a signed-in account (a guest has no daily challenge, so no
 * card), then WORDBOOK, muted for a guest. It starts no duel itself.
 */
export function Hub({ packId }: { packId: string }) {
  const t = useTranslations();
  const router = useRouter();
  const signedIn = useSignedIn();

  return (
    <Screen>
      <View style={styles.topBar}>
        <Image
          source={logoBar}
          accessibilityRole="header"
          accessibilityLabel={GAME_NAME}
          style={styles.logo}
        />
        <AccountCorner packId={packId} />
      </View>
      <ScrollView contentContainerStyle={styles.content}>
        <HubCard
          icon={<PixelArt rows={PLAY_ROWS} px={6} color={colors.ink} />}
          name={t("nav.single")}
          line={t("nav.singleLine")}
          edge={colors.accent}
          light
          onPress={() => router.push("/single-player")}
        />
        <MultiplayerCard signedIn={signedIn} />
        {signedIn && <DailyCard packId={packId} />}
        <WordbookCard signedIn={signedIn} />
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
  content: { gap: 22, paddingTop: 22, paddingRight: 8, paddingBottom: 16 },
});
