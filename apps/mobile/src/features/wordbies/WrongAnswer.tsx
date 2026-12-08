import { WORDBIES } from "@fluency-arcade/core/config/game";
import { useEffect, useState } from "react";
import { Animated, StyleSheet, Text } from "react-native";
import { useTranslations } from "use-intl";

import { useAnnounce } from "@/lib/useAnnounce";
import { BORDER, colors, fonts } from "@/theme/theme";

import { stepRange } from "./wordbiesLayout";

/** The shake after a wrong answer, a jump every 60 ms: the web's (`wordbies.module.css`). */
const SHAKE = [-8, 8, -6, 4, 0];

/** The input's shake for each wrong answer `wrongKey` counts; none with reduced motion. */
export function useShake(wrongKey: number, still: boolean) {
  const [shake] = useState(() => new Animated.Value(0));

  useEffect(() => {
    if (wrongKey === 0 || still) {
      return;
    }

    const run = Animated.sequence(
      SHAKE.map((toValue) =>
        Animated.timing(shake, {
          toValue,
          delay: 60,
          duration: 0,
          useNativeDriver: true,
        }),
      ),
    );

    run.start();

    return () => run.stop();
  }, [shake, wrongKey, still]);

  return shake;
}

/** The stun draining away under the input; mounted for each wrong answer, gone once the stun is over. */
export function LockBar({ still }: { still: boolean }) {
  const [drain] = useState(() => new Animated.Value(0));
  const [over, setOver] = useState(false);

  useEffect(() => {
    const run = Animated.timing(drain, {
      toValue: 1,
      duration: WORDBIES.stunMs,
      useNativeDriver: true,
    });

    run.start(({ finished }) => {
      if (finished) {
        setOver(true);
      }
    });

    return () => run.stop();
  }, [drain]);

  if (over) {
    return null;
  }

  const scaleX = drain.interpolate(stepRange(5, 1, 0));

  return (
    <Animated.View
      style={[styles.lockBar, !still && { transform: [{ scaleX }] }]}
    />
  );
}

/** LOCKED beside the input while a wrong answer's stun lasts; mounted for each. */
export function Locked() {
  const t = useTranslations();
  const [over, setOver] = useState(false);

  useAnnounce(t("wordbies.locked"));

  useEffect(() => {
    const id = setTimeout(() => setOver(true), WORDBIES.stunMs);

    return () => clearTimeout(id);
  }, []);

  return over ? null : (
    <Text style={styles.locked}>{t("wordbies.locked")}</Text>
  );
}

const styles = StyleSheet.create({
  // The stun draining away under the input, from its left edge.
  lockBar: {
    position: "absolute",
    right: BORDER,
    bottom: BORDER,
    left: BORDER,
    height: 6,
    backgroundColor: colors.rivalInk,
    transformOrigin: "left",
  },
  locked: {
    fontFamily: fonts.pixelBold,
    fontSize: 16,
    letterSpacing: 2,
    color: colors.wrongInk,
  },
});
