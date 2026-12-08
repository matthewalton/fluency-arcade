import { LABELS } from "@fluency-arcade/core/features/wordbook/itemLabel";
import { StyleSheet, Text, View } from "react-native";
import { useTranslations } from "use-intl";

import { colors } from "@/theme/theme";

import { boardStyles } from "./boardStyles";
import { LABEL_COLOR, LabelMeter } from "./LabelMeter";
import { Panel } from "./Panel";

/** Each skeleton row's word block widths, so the column doesn't read as one bar. */
const WIDTHS = [96, 72, 120, 84, 64] as const;
/** FOCUS TODAY's item blocks, as wide as the board's loading moment draws them. */
const CHIPS = [92, 104, 96, 74] as const;

/**
 * The Wordbook while the pack's words and the account's Wordbook load (board
 * Wb52, app, loading): FOCUS TODAY and PROGRESS with their headings and flat
 * blocks where their numbers go, then the panel with the tools' and rows'
 * blocks. No spinner; hidden from screen readers but for one LOADING… line.
 */
export function WordbookSkeleton() {
  const t = useTranslations();

  return (
    <>
      <Text
        accessibilityRole="text"
        accessibilityLiveRegion="polite"
        style={styles.status}
      >
        {t("wordbook.loading")}
      </Text>
      <View
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
        style={styles.skeleton}
      >
        <View style={boardStyles.board}>
          <Text style={boardStyles.title}>{t("wordbook.focus.title")}</Text>
          <View style={styles.chips}>
            {CHIPS.map((width) => (
              <View key={width} style={[styles.block, { width, height: 40 }]} />
            ))}
          </View>
          <Text style={boardStyles.caption}>
            {t("wordbook.focus.weakTitle")}
          </Text>
          <View style={[styles.block, styles.weak]} />
          <View style={[styles.block, styles.action]} />
        </View>
        <View style={boardStyles.board}>
          <Text style={boardStyles.title}>{t("wordbook.progress.title")}</Text>
          <View style={styles.counts}>
            {LABELS.map((label) => (
              <View
                key={label}
                style={[styles.count, { backgroundColor: LABEL_COLOR[label] }]}
              >
                <LabelMeter label={label} size={6} />
                <View style={styles.countN} />
              </View>
            ))}
          </View>
          <View style={[styles.block, styles.charts]} />
        </View>
        <Panel>
          <View style={styles.tools}>
            <View style={[styles.block, styles.search]} />
            <View style={[styles.block, styles.filter]} />
          </View>
          <View style={styles.rows}>
            {WIDTHS.map((width) => (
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
        </Panel>
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  // Read out, not shown: the blocks are what a sighted player sees.
  status: { position: "absolute", width: 1, height: 1, opacity: 0 },
  skeleton: { gap: 16 },
  block: { backgroundColor: colors.track },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  weak: { width: "78%", height: 18 },
  action: { width: 152, height: 44 },
  counts: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  count: {
    width: "48.5%",
    flexGrow: 1,
    gap: 6,
    height: 61,
    paddingHorizontal: 8,
    paddingTop: 8,
    borderWidth: 3,
    borderColor: colors.ink,
  },
  countN: { width: 44, height: 22, backgroundColor: "rgba(42, 36, 64, 0.12)" },
  charts: { height: 96 },
  tools: { flexDirection: "row", gap: 8, padding: 12, paddingBottom: 0 },
  search: { flex: 1, height: 40 },
  filter: { width: 120, height: 40 },
  rows: { marginTop: 12, borderTopWidth: 3, borderColor: colors.ink },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    height: 55,
    paddingHorizontal: 12,
    borderBottomWidth: 3,
    borderColor: colors.track,
  },
  target: { height: 20 },
  base: { width: 56, height: 14 },
  meta: { flex: 1, alignItems: "flex-end", gap: 6 },
  metaMain: { width: 48, height: 16 },
  metaSub: { width: 64, height: 10 },
});
