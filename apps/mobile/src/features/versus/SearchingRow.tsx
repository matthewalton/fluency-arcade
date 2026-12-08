import { useSyncExternalStore } from "react";
import { StyleSheet, Text, View } from "react-native";
import { useTranslations } from "use-intl";

import { PixelButton } from "@/components/ui/PixelButton";
import { useReduceMotion } from "@/lib/useReduceMotion";
import { colors, fonts } from "@/theme/theme";

/** The ellipsis fills in a dot at a time over this long, as the web's `findingDots` (1.6s in four steps). */
const STEP_MS = 400;
const STEPS = 4;

function subscribe(onStep: () => void) {
  const id = setInterval(onStep, STEP_MS);

  return () => clearInterval(id);
}

const stepNow = () => Math.floor(Date.now() / STEP_MS) % STEPS;
const still = () => () => undefined;
const full = () => STEPS - 1;

/**
 * An open room's waiting line, in place of the room code, as the web's:
 * FINDING AN OPPONENT with its ellipsis filling in, and CANCEL, which leaves
 * the room for the Versus page.
 */
export function SearchingRow({ onCancel }: { onCancel: () => void }) {
  const t = useTranslations();
  const reduceMotion = useReduceMotion();
  // How much of the ellipsis shows: none, a third, two thirds, all; all while motion is reduced.
  const step = useSyncExternalStore(
    reduceMotion ? still : subscribe,
    reduceMotion ? full : stepNow,
  );

  return (
    <View style={styles.row}>
      <View
        accessible
        accessibilityRole="alert"
        accessibilityLabel={t("versus.finding")}
        style={styles.finding}
      >
        <Text style={styles.text}>{t("versus.finding")}</Text>
        <View>
          {/* Holds the ellipsis's width; the clipped copy over it shows its first `step` thirds. */}
          <Text style={[styles.text, styles.hidden]}>
            {t("versus.findingDots")}
          </Text>
          <View
            style={[
              styles.dots,
              { width: `${String((step / (STEPS - 1)) * 100)}%` },
            ]}
          >
            <Text style={styles.text}>{t("versus.findingDots")}</Text>
          </View>
        </View>
      </View>
      <PixelButton
        variant="quiet"
        label={t("versus.cancel")}
        onPress={onCancel}
        style={styles.cancel}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  row: { alignItems: "center", gap: 14 },
  finding: { flexDirection: "row" },
  text: {
    fontFamily: fonts.pixelBold,
    fontSize: 20,
    letterSpacing: 3,
    color: colors.accent,
  },
  hidden: { opacity: 0 },
  dots: {
    position: "absolute",
    top: 0,
    bottom: 0,
    left: 0,
    overflow: "hidden",
  },
  cancel: { minHeight: 50, paddingHorizontal: 24 },
});
