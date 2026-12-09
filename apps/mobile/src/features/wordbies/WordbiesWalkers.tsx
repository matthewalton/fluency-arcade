import { WORDBIES } from "@fluency-arcade/core/config/game";
import type {
  Fallen,
  Reached,
  Wordbie,
} from "@fluency-arcade/core/features/wordbies/wordbies";
import { knockoutPoints } from "@fluency-arcade/core/features/wordbies/wordbiesHints";
import { useEffect, useState } from "react";
import { Animated, StyleSheet, View } from "react-native";

import { LINEAR, stepRange } from "@/lib/pixelSteps";
import { useSpriteClock } from "@/lib/useSpriteClock";
import { colors, fonts } from "@/theme/theme";

import { WordbieSprite } from "./Sprite";
import {
  GROUND,
  STOP,
  tagBottom,
  walkSteps,
  WORDBIE_SIZE,
} from "./wordbiesLayout";
import { hintAt, Tag } from "./WordbieTag";

/** The scene's size once laid out: a walk crosses its width, tags read its height. */
export type SceneSize = { width: number; height: number };

/** Where a held Wordbie stands: its walk's share still to go at `at`, across the scene. */
const heldX = (wordbie: Wordbie, at: number, scene: SceneSize) =>
  (scene.width - STOP) *
  (1 - Math.min(1, (at - wordbie.spawnAt) / wordbie.walkMs));

/**
 * A Wordbie walking at Stik: from the scene's right edge to Stik over its
 * walk time, one step a walk frame, started `walked` ms in. It stops where
 * it is while the run is paused, and is remounted when the run comes back,
 * so its walk always matches the run clock. From half its walk its tag fills
 * in its answer as of `at`, the run clock's last beat.
 */
export function Walker({
  wordbie,
  at,
  walked,
  scene,
  closest,
  paused,
  still,
}: {
  wordbie: Wordbie;
  at: number;
  walked: number;
  scene: SceneSize;
  closest: boolean;
  paused: boolean;
  still: boolean;
}) {
  const { walkMs } = wordbie;
  const [progress] = useState(() => new Animated.Value(walked / walkMs));

  useEffect(() => {
    if (paused) {
      return;
    }

    const walk = Animated.timing(progress, {
      toValue: 1,
      duration: Math.max(0, walkMs - walked),
      easing: LINEAR,
      useNativeDriver: true,
    });

    walk.start();

    return () => walk.stop();
  }, [progress, paused, walkMs, walked]);

  const translateX = progress.interpolate(
    stepRange(walkSteps(walkMs), scene.width - STOP, 0),
  );

  return (
    <Animated.View
      style={[
        styles.walker,
        closest && styles.closest,
        { transform: [{ translateX }] },
      ]}
    >
      <Tag
        t={wordbie.round.prompt}
        hint={hintAt(wordbie, at)}
        bottom={tagBottom(wordbie.tagLevel, scene.height)}
        tone={closest ? "closest" : "plain"}
      />
      <WordbieSprite still={still || paused} />
    </Animated.View>
  );
}

/** A Wordbie just knocked out, held where it stood: its answer on a teal tag, its points rising (+0 once letters showed), and its knockout frames. */
export function Knockout({
  fallen: { wordbie, at },
  scene,
  still,
}: {
  fallen: Fallen;
  scene: SceneSize;
  still: boolean;
}) {
  const translateY = useSpriteClock({
    ms: WORDBIES.knockoutMs,
    still,
    once: true,
  }).interpolate(stepRange(5, 0, -30));

  return (
    <View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={[
        styles.walker,
        { transform: [{ translateX: heldX(wordbie, at, scene) }] },
      ]}
    >
      <Tag
        t={wordbie.round.reveal}
        bottom={tagBottom(wordbie.tagLevel, scene.height)}
        tone="hit"
      />
      <Animated.Text style={[styles.plusOne, { transform: [{ translateY }] }]}>
        +{knockoutPoints(wordbie, at)}
      </Animated.Text>
      <WordbieSprite knockoutMs={WORDBIES.knockoutMs} still={still} />
    </View>
  );
}

/** A Wordbie that just reached Stik, held where it reached him: its answer on a red tag, then it fades. */
export function Miss({
  reached: { wordbie, at },
  scene,
  still,
}: {
  reached: Reached;
  scene: SceneSize;
  still: boolean;
}) {
  // The web's fade: whole for most of the time, then two steps down.
  const opacity = useSpriteClock({
    ms: WORDBIES.missTagMs,
    still,
    once: true,
  }).interpolate({
    inputRange: [0, 0.7, 0.7, 0.85, 0.85, 1],
    outputRange: [1, 1, 0.6, 0.6, 0.3, 0.3],
  });

  return (
    <Animated.View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={[
        styles.walker,
        styles.missed,
        { opacity, transform: [{ translateX: heldX(wordbie, at, scene) }] },
      ]}
    >
      <Tag
        t={wordbie.round.reveal}
        bottom={tagBottom(wordbie.tagLevel, scene.height)}
        tone="miss"
      />
      <WordbieSprite still />
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  walker: {
    position: "absolute",
    bottom: GROUND,
    left: STOP,
    zIndex: 2,
    ...WORDBIE_SIZE,
  },
  // The closest to Stik: its tag on top.
  closest: { zIndex: 3 },
  // Over the walkers, so the answer reads.
  missed: { zIndex: 4 },
  plusOne: {
    position: "absolute",
    bottom: WORDBIE_SIZE.height + 44,
    alignSelf: "center",
    fontFamily: fonts.pixelBold,
    fontSize: 22,
    color: colors.accent,
    textShadowColor: colors.night,
    textShadowOffset: { width: 3, height: 3 },
    textShadowRadius: 0,
  },
});
