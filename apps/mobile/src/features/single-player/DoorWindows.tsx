import type { GamePick } from "@fluency-arcade/core/features/versus/gameCards";
import { Image, StyleSheet, Text, View } from "react-native";
import { useTranslations } from "use-intl";

import { PixelArt } from "@/components/ui/PixelArt";
import { GAME_ICONS } from "@/features/versus/gameIcons";
import { StikSprite, WordbieSprite } from "@/features/wordbies/Sprite";
import { useReduceMotion } from "@/lib/useReduceMotion";
import { BORDER, colors, fonts, pixelShadow } from "@/theme/theme";

import graveyard from "../../../assets/brand/wordbies/graveyard.png";

/** A score as the four digits the game shows (0042). */
const padScore = (score: number) => String(score).padStart(4, "0");

/** The ground both windows stand on, from their bottom edge. */
const GROUND = 26;

/** The minigames whose cards stand in the MINIGAMES door's window, left to right. */
const SCENE_GAMES = [
  "word-strike",
  "gap-guard",
  "listening",
] as const satisfies readonly GamePick[];

/** The WORDBIES door's window: the graveyard, Stik idling and a Wordbie walking in place with its word, and an account's BEST. */
export function WordbiesWindow({ best }: { best: number | undefined }) {
  const t = useTranslations();
  const reduceMotion = useReduceMotion();

  return (
    <View style={[styles.window, styles.night]}>
      <Image
        source={graveyard}
        accessibilityElementsHidden
        importantForAccessibility="no"
        style={styles.graveyard}
      />
      <StikSprite
        pose="idle"
        reactMs={0}
        still={reduceMotion}
        style={styles.stik}
      />
      <View style={styles.walker}>
        <View style={styles.tagSlot}>
          <Text style={styles.tag}>{t("singlePlayer.sceneWord")}</Text>
        </View>
        <WordbieSprite still={reduceMotion} />
      </View>
      {best !== undefined && (
        <View style={styles.best}>
          <Text style={styles.bestNum}>{padScore(best)}</Text>
          <Text style={styles.bestLabel}>{t("singlePlayer.best")}</Text>
        </View>
      )}
    </View>
  );
}

/** The MINIGAMES door's window, the size of WORDBIES': three minigames' cards on the dark screen, each with its game icon and name. */
export function MinigamesWindow() {
  const t = useTranslations();

  return (
    <View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={[styles.window, styles.games]}
    >
      <View style={styles.ground} />
      <View style={styles.cards}>
        {SCENE_GAMES.map((game, i) => {
          const icon = GAME_ICONS[game];
          const face = i === 1 ? colors.accent : colors.board;

          return (
            <View
              key={game}
              style={[
                styles.card,
                { backgroundColor: face },
                i === 1 && styles.raised,
              ]}
            >
              <View>
                <PixelArt rows={icon.main} px={3} color={colors.ink} />
                <View style={StyleSheet.absoluteFill}>
                  <PixelArt
                    rows={icon.second}
                    px={3}
                    color={icon.hole ? face : colors.rival}
                  />
                </View>
              </View>
              <Text style={styles.cardName}>
                {t(`modes.${game}`).toUpperCase()}
              </Text>
            </View>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  window: {
    height: 150,
    overflow: "hidden",
    borderWidth: BORDER,
    borderColor: colors.night,
  },
  night: { backgroundColor: colors.night },
  graveyard: {
    position: "absolute",
    bottom: 0,
    left: 0,
    width: 768,
    height: 240,
  },
  stik: { position: "absolute", bottom: GROUND, left: 6 },
  walker: { position: "absolute", bottom: GROUND, left: 120 },
  // Centres the tag over the Wordbie, whatever its width.
  tagSlot: {
    position: "absolute",
    bottom: 86,
    left: -40,
    right: -40,
    alignItems: "center",
  },
  tag: {
    paddingHorizontal: 10,
    paddingVertical: 3,
    fontFamily: fonts.words,
    fontSize: 18,
    lineHeight: 21,
    color: colors.ink,
    backgroundColor: colors.board,
    borderWidth: 3,
    borderColor: colors.night,
    boxShadow: pixelShadow(3, colors.night),
  },
  best: {
    position: "absolute",
    top: 10,
    right: 10,
    alignItems: "flex-end",
    gap: 2,
    paddingHorizontal: 10,
    paddingVertical: 6,
    backgroundColor: colors.board,
    borderWidth: 3,
    borderColor: colors.night,
  },
  bestNum: {
    fontFamily: fonts.pixelBold,
    fontSize: 22,
    lineHeight: 22,
    color: colors.ink,
  },
  bestLabel: {
    fontFamily: fonts.pixel,
    fontSize: 11,
    lineHeight: 11,
    letterSpacing: 2,
    color: colors.muted,
  },
  games: { backgroundColor: colors.screen },
  ground: {
    position: "absolute",
    right: 0,
    bottom: 0,
    left: 0,
    height: GROUND,
    backgroundColor: colors.night,
  },
  cards: {
    position: "absolute",
    right: 0,
    bottom: GROUND,
    left: 0,
    flexDirection: "row",
    alignItems: "flex-end",
    justifyContent: "center",
    gap: 6,
  },
  card: {
    alignItems: "center",
    justifyContent: "center",
    gap: 4,
    width: 62,
    height: 76,
    padding: 4,
    borderWidth: BORDER,
    borderColor: colors.ink,
    boxShadow: pixelShadow(4),
  },
  raised: { marginBottom: 10 },
  cardName: {
    fontFamily: fonts.pixelBold,
    fontSize: 9,
    lineHeight: 10,
    color: colors.ink,
    textAlign: "center",
  },
});
