import { useEffect, useState } from "react";
import { AccessibilityInfo } from "react-native";

/** Whether the device asks for reduced motion: flashes and shakes are left out. */
export function useReduceMotion(): boolean {
  const [reduce, setReduce] = useState(false);

  useEffect(() => {
    let live = true;
    const load = async () => {
      const enabled = await AccessibilityInfo.isReduceMotionEnabled();

      if (live) {
        setReduce(enabled);
      }
    };

    void load();
    const subscription = AccessibilityInfo.addEventListener(
      "reduceMotionChanged",
      setReduce,
    );

    return () => {
      live = false;
      subscription.remove();
    };
  }, []);

  return reduce;
}
