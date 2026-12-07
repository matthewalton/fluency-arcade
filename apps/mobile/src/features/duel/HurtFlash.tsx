import { useEffect, useState } from "react";
import { Animated, StyleSheet } from "react-native";

import { colors } from "@/theme/theme";

/** The red frame that flashes twice when a heart of yours breaks. */
export function HurtFlash() {
  const [opacity] = useState(() => new Animated.Value(1));

  useEffect(() => {
    const flash = Animated.sequence(
      [0, 1, 0].map((toValue) =>
        Animated.timing(opacity, {
          toValue,
          delay: 120,
          duration: 0,
          useNativeDriver: true,
        }),
      ),
    );

    flash.start();

    return () => flash.stop();
  }, [opacity]);

  return (
    <Animated.View pointerEvents="none" style={[styles.hurt, { opacity }]} />
  );
}

const styles = StyleSheet.create({
  hurt: {
    position: "absolute",
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    borderWidth: 8,
    borderColor: colors.rival,
  },
});
