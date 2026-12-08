import { useEffect, useEffectEvent, useState } from "react";
import { Animated } from "react-native";

import { LINEAR } from "@/features/wordbies/wordbiesLayout";

/**
 * A value running from 0 to 1 over `ms`, on a loop or `once` (then calling
 * `onEnd`), for one of Stik's moving parts. `still` holds it at 0.
 */
export function useStikClock(
  ms: number,
  still: boolean,
  once = false,
  onEnd?: () => void,
): Animated.Value {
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
    const run = once ? play : Animated.loop(play);

    run.start(({ finished }) => {
      if (finished) {
        ended();
      }
    });

    return () => run.stop();
  }, [clock, ms, once, still]);

  return clock;
}
