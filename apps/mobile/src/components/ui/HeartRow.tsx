import { HEART_ROWS } from "@fluency-arcade/core/config/pixelArt";
import { StyleSheet, View } from "react-native";

import { colors, HEART_PX } from "@/theme/theme";

import { PixelArt } from "./PixelArt";

/** A full heart's one white pixel. */
const SHINE = ["0000000", "0100000"];

/** A row of pixel hearts: `count` full ones of `max`, the rest empty. */
export function HeartRow({
  count,
  max,
  label,
}: {
  count: number;
  max: number;
  label: string;
}) {
  return (
    <View
      accessible
      accessibilityRole="image"
      accessibilityLabel={label}
      style={styles.row}
    >
      {/* Index keys: the hearts are fixed while shown. */}
      {Array.from({ length: max }, (_, i) => (
        <View key={i}>
          <PixelArt
            rows={HEART_ROWS}
            px={HEART_PX}
            color={i < count ? colors.player : colors.line}
          />
          {i < count && (
            <View style={StyleSheet.absoluteFill}>
              <PixelArt rows={SHINE} px={HEART_PX} color="#fff" />
            </View>
          )}
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", gap: HEART_PX * 1.5 },
});
