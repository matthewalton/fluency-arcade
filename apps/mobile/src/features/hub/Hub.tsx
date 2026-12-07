import { DIFFICULTIES, GAME_NAME } from "@fluency-arcade/core/config/game";
import { getPackShell, loadPack } from "@fluency-arcade/core/packs/index";
import { useRouter } from "expo-router";
import { Suspense, use } from "react";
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
import { ToggleRow } from "@/components/ui/ToggleRow";
import { AccountRow } from "@/features/account/AccountRow";
import { PackFlag } from "@/features/language/PackFlag";
import { useSettings } from "@/features/settings/SettingsProvider";
import { MINIGAME_IDS, minigamesFor } from "@/game/minigames/mobileMinigames";
import { BORDER, colors, fonts } from "@/theme/theme";

import logoBar from "../../../assets/brand/logoBar.png";
import { MinigameCard, MinigameCardFallback } from "./MinigameCard";

/**
 * The hub: the game's name, the chosen language (which opens the language
 * step), the account entry, the difficulty switch, and a card for each minigame the pack can
 * play. It starts no duel itself.
 */
export function Hub({ packId }: { packId: string }) {
  const t = useTranslations();
  const router = useRouter();
  const { difficulty, setDifficulty } = useSettings();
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
        <View style={styles.setting}>
          <Text style={styles.settingLabel}>
            {t("difficulty.label").toUpperCase()}
          </Text>
          <ToggleRow
            label={t("difficulty.label")}
            options={DIFFICULTIES.map((d) => ({
              value: d,
              label: t(`difficulty.names.${d}`),
            }))}
            value={difficulty}
            onChange={setDifficulty}
          />
        </View>
        <Suspense
          fallback={MINIGAME_IDS.map((id) => (
            <MinigameCardFallback key={id} />
          ))}
        >
          <MinigameCards packId={packId} />
        </Suspense>
      </ScrollView>
    </Screen>
  );
}

/** The pack's minigame cards; waits for its words and gaps, which say what it can play. */
function MinigameCards({ packId }: { packId: string }) {
  const router = useRouter();
  const pack = use(loadPack(packId));

  return minigamesFor(pack).map((id) => (
    <MinigameCard
      key={id}
      id={id}
      language={pack.meta.target.name}
      onPlay={() =>
        router.push({ pathname: "/play/[minigame]", params: { minigame: id } })
      }
    />
  ));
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
  setting: { gap: 8 },
  settingLabel: {
    fontFamily: fonts.pixelBold,
    fontSize: 14,
    letterSpacing: 2,
    color: colors.line,
  },
});
