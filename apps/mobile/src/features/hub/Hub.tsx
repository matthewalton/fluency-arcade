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
import { useSignedIn } from "@/features/account/authClient";
import { DailyCard } from "@/features/daily/DailyCard";
import { PackFlag } from "@/features/language/PackFlag";
import { MultiplayerCard } from "@/features/multiplayer/MultiplayerCard";
import { SoundButton } from "@/features/sound/SoundButton";
import { WordbookCard } from "@/features/wordbook/WordbookCard";
import { BORDER, colors, fonts } from "@/theme/theme";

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
 * The hub: the game's name, the chosen language (which opens the language
 * step), the sound button, the account entry, and a card per area the app has: SINGLE PLAYER,
 * MULTIPLAYER (muted for a guest), DAILY for a signed-in account (a guest has no daily challenge, so no
 * card), then WORDBOOK, muted for a guest. It starts no duel itself.
 */
export function Hub({ packId }: { packId: string }) {
  const t = useTranslations();
  const router = useRouter();
  const { target, flag } = getPackShell(packId).meta;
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
        <SoundButton />
      </View>
      <AccountRow />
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
});
