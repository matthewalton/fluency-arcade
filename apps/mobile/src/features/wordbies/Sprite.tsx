import { useEffect, useEffectEvent, useState } from "react";
import {
  Animated,
  type ImageSourcePropType,
  type StyleProp,
  View,
  type ViewStyle,
} from "react-native";

import stikSheet from "../../../assets/brand/wordbies/stikSheet.png";
import wordbieSheet from "../../../assets/brand/wordbies/wordbie.png";
import { LINEAR, stepRange, STIK_SIZE, WORDBIE_SIZE } from "./wordbiesLayout";

type Size = { width: number; height: number };

/**
 * One sprite of a sheet, its frames side by side on row `row`: frames
 * `first` to `first + frames - 1` play over `ms`, one jump a frame, on a
 * loop or `once` (holding the last), after `delayMs` on the first frame.
 * `still` holds the first frame (reduced motion, or a paused run).
 * Decorative: what it shows is said around it.
 */
function Sprite({
  source,
  frame,
  sheet,
  row = 0,
  first = 0,
  frames,
  ms,
  once = false,
  delayMs = 0,
  still = false,
  onEnd,
  style,
}: {
  source: ImageSourcePropType;
  frame: Size;
  sheet: Size;
  row?: number;
  first?: number;
  frames: number;
  ms: number;
  once?: boolean;
  delayMs?: number;
  still?: boolean;
  /** Called when a sprite played `once` has shown its last frame. */
  onEnd?: () => void;
  style?: StyleProp<ViewStyle>;
}) {
  const [progress] = useState(() => new Animated.Value(0));
  const ended = useEffectEvent(() => onEnd?.());

  useEffect(() => {
    if (still) {
      return;
    }

    const play = Animated.timing(progress, {
      toValue: 1,
      duration: ms,
      easing: LINEAR,
      useNativeDriver: true,
    });
    const run = Animated.sequence([
      Animated.delay(delayMs),
      once ? play : Animated.loop(play),
    ]);

    run.start(({ finished }) => {
      if (finished) {
        ended();
      }
    });

    return () => run.stop();
  }, [progress, ms, once, delayMs, still]);

  const translateX = progress.interpolate(
    stepRange(frames, -first * frame.width, -(first + frames) * frame.width),
  );

  return (
    <View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={[{ ...frame, overflow: "hidden" }, style]}
    >
      <Animated.Image
        source={source}
        style={{
          ...sheet,
          transform: [{ translateX }, { translateY: -row * frame.height }],
        }}
      />
    </View>
  );
}

/** Stik's poses on his sheet (`public/brand/stik/stik.png`): one row each, with its frames. */
const STIK_POSES = {
  idle: { row: 0, frames: 6, ms: 1140 },
  right: { row: 1, frames: 8 },
  miss: { row: 2, frames: 8 },
} as const;

/**
 * Stik on the Wordbies sheet's scale: idling, or playing a reaction once
 * (`reactMs` long) and idling again. Key it by the event, so the same
 * reaction twice plays twice.
 */
export function StikSprite({
  pose,
  reactMs,
  still,
  style,
}: {
  pose: keyof typeof STIK_POSES;
  reactMs: number;
  still: boolean;
  style?: StyleProp<ViewStyle>;
}) {
  const [reacted, setReacted] = useState(false);
  const shown = reacted || pose === "idle" ? STIK_POSES.idle : STIK_POSES[pose];
  const reacting = shown !== STIK_POSES.idle;

  return (
    <Sprite
      key={reacting ? "react" : "idle"}
      source={stikSheet}
      frame={STIK_SIZE}
      sheet={{ width: 8 * STIK_SIZE.width, height: 3 * STIK_SIZE.height }}
      row={shown.row}
      frames={shown.frames}
      ms={reacting ? reactMs : STIK_POSES.idle.ms}
      once={reacting}
      // A reaction plays even with reduced motion: it is the run's news.
      still={still && !reacting}
      onEnd={reacting ? () => setReacted(true) : undefined}
      style={style}
    />
  );
}

/** The Wordbie sheet: 4 walk frames, then the knockout's 5 (hit flash, stagger, crumble, pages, dust). */
const WORDBIE_SHEET = {
  width: 9 * WORDBIE_SIZE.width,
  height: WORDBIE_SIZE.height,
};

/** A Wordbie walking, or knocked out (its knockout frames once, over `knockoutMs`). */
export function WordbieSprite({
  knockoutMs,
  still,
  delayMs,
  style,
}: {
  knockoutMs?: number;
  still: boolean;
  /** Holds the first frame this long before walking, so a group doesn't step together. */
  delayMs?: number;
  style?: StyleProp<ViewStyle>;
}) {
  if (knockoutMs !== undefined) {
    return (
      <Sprite
        source={wordbieSheet}
        frame={WORDBIE_SIZE}
        sheet={WORDBIE_SHEET}
        first={4}
        frames={5}
        ms={knockoutMs}
        once
        still={still}
        style={style}
      />
    );
  }

  return (
    <Sprite
      source={wordbieSheet}
      frame={WORDBIE_SIZE}
      sheet={WORDBIE_SHEET}
      frames={4}
      delayMs={delayMs}
      ms={640}
      still={still}
      style={style}
    />
  );
}
