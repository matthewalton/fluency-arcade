import { StyleSheet, Text, View } from "react-native";
import { useTranslations } from "use-intl";

import { colors } from "@/theme/theme";

/** Each skeleton row's word block widths, so the column doesn't read as one bar. */
const WIDTHS = [96, 72, 120, 84, 64, 108, 90, 76] as const;

/** Flat blocks in the rows' own layout and height, hidden from screen readers. */
export function SkeletonRows({ count }: { count: number }) {
  return (
    <View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      {WIDTHS.slice(0, count).map((width) => (
        <View key={width} style={styles.row}>
          <View style={[styles.block, styles.target, { width }]} />
          <View style={[styles.block, styles.base]} />
          <View style={styles.meta}>
            <View style={[styles.block, styles.metaMain]} />
            <View style={[styles.block, styles.metaSub]} />
          </View>
        </View>
      ))}
    </View>
  );
}

/**
 * The list's place while the pack's words and the tab's first page load:
 * flat rows in the list's layout, no spinner, with one LOADING… line for
 * screen readers.
 */
export function WordbookSkeleton() {
  const t = useTranslations();

  return (
    <View style={styles.list}>
      <Text
        accessibilityRole="text"
        accessibilityLiveRegion="polite"
        style={styles.status}
      >
        {t("wordbook.loading")}
      </Text>
      <SkeletonRows count={WIDTHS.length} />
    </View>
  );
}

const styles = StyleSheet.create({
  list: {
    flex: 1,
    marginTop: 8,
    overflow: "hidden",
    borderTopWidth: 3,
    borderColor: colors.track,
  },
  // Read out, not shown: the blocks are what a sighted player sees.
  status: { position: "absolute", width: 1, height: 1, opacity: 0 },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    height: 55,
    paddingHorizontal: 12,
    borderBottomWidth: 3,
    borderColor: colors.track,
  },
  block: { backgroundColor: colors.track },
  target: { height: 20 },
  base: { width: 56, height: 14 },
  meta: { flex: 1, alignItems: "flex-end", gap: 6 },
  metaMain: { width: 48, height: 16 },
  metaSub: { width: 64, height: 10 },
});
