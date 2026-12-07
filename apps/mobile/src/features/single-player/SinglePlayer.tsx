import { DIFFICULTIES } from "@fluency-arcade/core/config/game";
import { offersGauntlet } from "@fluency-arcade/core/features/gauntlet/gauntlet";
import { getPackShell, loadPack } from "@fluency-arcade/core/packs/index";
import { useRouter } from "expo-router";
import { Suspense, use } from "react";
import { ScrollView, StyleSheet, Text, View } from "react-native";
import { useTranslations } from "use-intl";

import { Screen } from "@/components/Screen";
import { PixelButton } from "@/components/ui/PixelButton";
import { ToggleRow } from "@/components/ui/ToggleRow";
import {
  GauntletCard,
  GauntletCardFallback,
} from "@/features/gauntlet/GauntletCard";
import { useSettings } from "@/features/settings/SettingsProvider";
import { SoundButton } from "@/features/sound/SoundButton";
import { useSpeaks } from "@/game/minigames/listening/useDeviceVoices";
import { MINIGAME_IDS, minigamesFor } from "@/game/minigames/mobileMinigames";
import { BORDER, colors, fonts, pixelShadow } from "@/theme/theme";

import { DirectionSwitch } from "./DirectionSwitch";
import { MinigameCard, MinigameCardFallback } from "./MinigameCard";

/**
 * The Single player area: BACK to the hub, the sound button and the area's
 * title strip, the
 * difficulty switch and Word Strike's direction switch, then the Gauntlet
 * card and a card for each minigame the pack can play, in the web app's order. It starts no duel
 * itself.
 */
export function SinglePlayer({ packId }: { packId: string }) {
  const t = useTranslations();
  const router = useRouter();
  const { difficulty, direction, setDifficulty, setDirection } = useSettings();

  return (
    <Screen>
      <View style={styles.bar}>
        <PixelButton
          variant="quiet"
          label="<"
          accessibilityLabel={t("nav.backAria")}
          onPress={() => router.dismissTo("/")}
          style={styles.back}
        />
        <SoundButton />
      </View>
      <Text accessibilityRole="header" style={styles.title}>
        {t("nav.single")}
      </Text>
      <ScrollView style={styles.scroll} contentContainerStyle={styles.content}>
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
        <View style={styles.setting}>
          <Text style={styles.settingLabel}>
            {t("modes.word-strike").toUpperCase()}
          </Text>
          <DirectionSwitch
            pack={getPackShell(packId)}
            value={direction}
            onChange={setDirection}
          />
        </View>
        <Suspense
          fallback={
            <>
              <GauntletCardFallback />
              {MINIGAME_IDS.map((id) => (
                <MinigameCardFallback key={id} />
              ))}
            </>
          }
        >
          <MinigameCards packId={packId} />
        </Suspense>
      </ScrollView>
    </Screen>
  );
}

/** The pack's cards, Gauntlet first while it can run; waits for its words and gaps, and the device's voices, which say what it can play. */
function MinigameCards({ packId }: { packId: string }) {
  const router = useRouter();
  const pack = use(loadPack(packId));
  const speaks = useSpeaks(pack.meta.target.code);
  const minigames = minigamesFor(pack, speaks);

  return (
    <>
      {offersGauntlet(minigames) && (
        <GauntletCard
          onPlay={() => router.push("/gauntlet")}
          onOpenLeaderboard={() => router.push("/leaderboard")}
        />
      )}
      {minigames.map((id) => (
        <MinigameCard
          key={id}
          id={id}
          language={pack.meta.target.name}
          onPlay={() =>
            router.push({
              pathname: "/play/[minigame]",
              params: { minigame: id },
            })
          }
        />
      ))}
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
  // The area's title on a strip in its colour, on its own row under BACK.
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
    backgroundColor: colors.accent,
    borderWidth: BORDER,
    borderColor: colors.accent,
    boxShadow: pixelShadow(6),
  },
  // Clear of the title strip's shadow, so a card scrolls away under a gap.
  scroll: { marginTop: 12 },
  content: { gap: 22, paddingTop: 14, paddingRight: 8, paddingBottom: 16 },
  setting: { gap: 8 },
  settingLabel: {
    fontFamily: fonts.pixelBold,
    fontSize: 14,
    letterSpacing: 2,
    color: colors.line,
  },
});
