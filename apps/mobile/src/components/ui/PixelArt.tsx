import { View } from "react-native";

/**
 * A small piece of pixel art: one string per row, `1` for a filled pixel,
 * each pixel `px` points square. Decorative; whatever it means is said by a
 * label beside or around it.
 */
export function PixelArt({
  rows,
  px,
  color,
}: {
  rows: readonly string[];
  px: number;
  color: string;
}) {
  return (
    <View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={{
        width: (rows.at(0)?.length ?? 0) * px,
        height: rows.length * px,
      }}
    >
      {/* Index keys: the art is fixed while shown. Each run of filled pixels in a row is one block. */}
      {rows.flatMap((row, y) =>
        [...row.matchAll(/1+/g)].map((run) => (
          <View
            key={`${y}-${run.index}`}
            style={{
              position: "absolute",
              left: run.index * px,
              top: y * px,
              width: run[0].length * px,
              height: px,
              backgroundColor: color,
            }}
          />
        )),
      )}
    </View>
  );
}
