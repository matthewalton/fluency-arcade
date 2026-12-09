import { RULES } from "@fluency-arcade/core/config/game";
import {
  arrivesAt,
  walkedAtResume,
  type Wordbie,
  type WordbiesState,
} from "@fluency-arcade/core/features/wordbies/wordbies";
import { type ReactNode, useState } from "react";
import { Image, StyleSheet, View } from "react-native";

import { Stik } from "@/features/coach/Stik";
import { ART } from "@/lib/pixelSteps";
import { useReduceMotion } from "@/lib/useReduceMotion";
import { colors } from "@/theme/theme";

import graveyard from "../../../assets/brand/wordbies/graveyard.png";
import { GROUND, STIK_LEFT } from "./wordbiesLayout";
import { Knockout, Miss, type SceneSize, Walker } from "./WordbiesWalkers";

/**
 * The graveyard (round 53, option A): Stik at the left, the Wordbies walking
 * in from the right with their words on paper tags, the ones just
 * knocked out and the ones that just reached Stik. `overlay` sits over it: START, the countdown or the WAVE
 * band. Everything stops while the run is paused. It takes the board's
 * room left over, so with the keyboard up it shrinks and stays in view.
 */
export function WordbiesScene({
  state,
  overlay,
}: {
  state: WordbiesState;
  overlay: ReactNode;
}) {
  const reduceMotion = useReduceMotion();
  const [scene, setScene] = useState<SceneSize | null>(null);
  const paused = state.pausedAt !== null;
  const banded = state.bandUntil !== null;
  // The first to arrive (Hermes has no `toSorted`, and the run's list stays as it is).
  const closest = state.walking.reduce<Wordbie | undefined>(
    (first, w) => (first && arrivesAt(first) <= arrivesAt(w) ? first : w),
    undefined,
  );

  return (
    <View
      onLayout={(e) => {
        const { width, height } = e.nativeEvent.layout;

        setScene({ width, height });
      }}
      style={styles.scene}
    >
      <Image
        source={graveyard}
        accessibilityElementsHidden
        importantForAccessibility="no"
        style={styles.graveyard}
      />
      <Stik
        key={banded ? `wave-${state.wave}` : `hurt-${state.hurtKey}`}
        pose={banded ? "right" : state.hurtKey > 0 ? "miss" : "idle"}
        reactMs={RULES.hitPauseMs}
        still={reduceMotion || paused}
        style={styles.stik}
      />
      {scene && (
        <>
          {state.fallen.map((f) => (
            <Knockout
              key={`ko-${f.wordbie.id}`}
              fallen={f}
              scene={scene}
              still={reduceMotion || paused}
            />
          ))}
          {state.reached.map((r) => (
            <Miss
              key={`miss-${r.wordbie.id}`}
              reached={r}
              scene={scene}
              still={reduceMotion || paused}
            />
          ))}
          {state.walking.map((b) => (
            <Walker
              key={`${b.id}-${state.resumedAt ?? 0}`}
              wordbie={b}
              at={state.clockAt}
              walked={walkedAtResume(state, b)}
              scene={scene}
              closest={b === closest}
              paused={paused}
              still={reduceMotion}
            />
          ))}
        </>
      )}
      {overlay}
    </View>
  );
}

const styles = StyleSheet.create({
  scene: {
    flex: 1,
    minHeight: 60 * ART,
    overflow: "hidden",
    backgroundColor: colors.night,
    borderTopWidth: 4,
    borderColor: colors.ink,
  },
  // The art's own size, held to the bottom left; the night fills above and to the right.
  graveyard: {
    position: "absolute",
    bottom: 0,
    left: 0,
    width: 768,
    height: 240,
  },
  stik: { position: "absolute", bottom: GROUND, left: STIK_LEFT, zIndex: 1 },
});
