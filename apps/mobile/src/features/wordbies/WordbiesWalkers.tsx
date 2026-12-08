import { WORDBIES } from "@fluency-arcade/core/config/game";
import type {
  Fallen,
  Wordbie,
} from "@fluency-arcade/core/features/wordbies/wordbies";
import type { LangText as LangTextValue } from "@fluency-arcade/core/game/types";
import { useEffect, useState } from "react";
import { Animated, StyleSheet, View } from "react-native";

import { LangText } from "@/components/LangText";
import { LINEAR, stepRange } from "@/lib/pixelSteps";
import { colors, fonts } from "@/theme/theme";

import { WordbieSprite } from "./Sprite";
import {
  GROUND,
  STOP,
  TAG,
  tagBottom,
  walkSteps,
  WORDBIE_SIZE,
} from "./wordbiesLayout";

/** The scene's size once laid out: a walk crosses its width, tags read its height. */
export type SceneSize = { width: number; height: number };

/** A Wordbie's word on its paper tag, centred over it at `bottom`: edged red on the one closest to Stik, teal once knocked out. */
function Tag({
  t,
  bottom,
  tone,
}: {
  t: LangTextValue;
  bottom: number;
  tone: "plain" | "closest" | "hit";
}) {
  return (
    <View pointerEvents="none" style={[styles.tagSlot, { bottom }]}>
      <View
        style={[
          styles.tag,
          tone === "closest" && styles.tagClosest,
          tone === "hit" && styles.tagHit,
        ]}
      >
        <LangText t={t} style={styles.tagText} />
      </View>
    </View>
  );
}

/**
 * A Wordbie walking at Stik: from the scene's right edge to Stik over its
 * walk time, one step a walk frame, started `walked` ms in. It stops where
 * it is while the run is paused, and is remounted when the run comes back,
 * so its walk always matches the run clock.
 */
export function Walker({
  wordbie,
  walked,
  scene,
  closest,
  paused,
  still,
}: {
  wordbie: Wordbie;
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
        bottom={tagBottom(wordbie.tagLevel, scene.height)}
        tone={closest ? "closest" : "plain"}
      />
      <WordbieSprite still={still || paused} />
    </Animated.View>
  );
}

/** A Wordbie just knocked out, held where it stood: its answer on a teal tag, +1 rising, and its knockout frames. */
export function Knockout({
  fallen,
  scene,
  still,
}: {
  fallen: Fallen;
  scene: SceneSize;
  still: boolean;
}) {
  const { wordbie, at } = fallen;
  const left = 1 - Math.min(1, (at - wordbie.spawnAt) / wordbie.walkMs);
  const [rise] = useState(() => new Animated.Value(0));

  useEffect(() => {
    if (still) {
      return;
    }

    const up = Animated.timing(rise, {
      toValue: 1,
      duration: WORDBIES.knockoutMs,
      easing: LINEAR,
      useNativeDriver: true,
    });

    up.start();

    return () => up.stop();
  }, [rise, still]);

  const translateY = rise.interpolate(stepRange(5, 0, -30));

  return (
    <View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={[
        styles.walker,
        { transform: [{ translateX: (scene.width - STOP) * left }] },
      ]}
    >
      <Tag
        t={wordbie.round.reveal}
        bottom={tagBottom(wordbie.tagLevel, scene.height)}
        tone="hit"
      />
      <Animated.Text style={[styles.plusOne, { transform: [{ translateY }] }]}>
        +1
      </Animated.Text>
      <WordbieSprite knockoutMs={WORDBIES.knockoutMs} still={still} />
    </View>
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
  // As wide as the widest tag, centred on the Wordbie, so the tag centres in it.
  tagSlot: {
    position: "absolute",
    left: (WORDBIE_SIZE.width - TAG.maxWidth) / 2,
    width: TAG.maxWidth,
    alignItems: "center",
  },
  tag: {
    paddingHorizontal: TAG.padX,
    paddingVertical: TAG.padY,
    backgroundColor: colors.board,
    borderWidth: TAG.edge,
    borderColor: colors.night,
    boxShadow: `4px 4px 0 ${colors.night}`,
  },
  tagClosest: { borderColor: colors.rivalInk },
  tagHit: { backgroundColor: colors.player },
  tagText: {
    fontSize: TAG.font,
    lineHeight: Math.round(TAG.font * 1.15),
    color: colors.ink,
    textAlign: "center",
  },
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
