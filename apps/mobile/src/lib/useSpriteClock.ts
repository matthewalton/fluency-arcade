import { useEffect, useEffectEvent, useState } from "react";
import { Animated } from "react-native";

import { LINEAR } from "@/lib/pixelSteps";

/**
 * A value running from 0 to 1 over `ms`, for a sprite's frames or one of its
 * moving parts: on a loop or `once` (then calling `onEnd`), after `delayMs`.
 * `still` holds it at 0.
 */
export function useSpriteClock({
  ms,
  still,
  once = false,
  delayMs = 0,
  onEnd,
}: {
  ms: number;
  still: boolean;
  once?: boolean;
  delayMs?: number;
  onEnd?: () => void;
}): Animated.Value {
  const [clock] = useState(() => new Animated.Value(0));
  const ended = useEffectEvent(() => onEnd?.());

  useEffect(() => {
    if (still) {
      return;
    }

    const play = Animated.timing(clock, {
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
  }, [clock, ms, once, delayMs, still]);

  return clock;
}
