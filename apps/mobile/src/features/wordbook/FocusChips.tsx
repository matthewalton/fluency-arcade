import type { WordbookBoards } from "@fluency-arcade/core/features/wordbook/wordbook";
import { targetText } from "@fluency-arcade/core/game/types";
import { findItem } from "@fluency-arcade/core/packs/index";
import type { LanguagePack } from "@fluency-arcade/core/packs/types";
import { StyleSheet, View } from "react-native";
import { useTranslations } from "use-intl";

import { LangText } from "@/components/LangText";
import { colors } from "@/theme/theme";

import { LabelMeter } from "./LabelMeter";

/** The focus items, each with its label's meter (read as its label) and its word. */
export function FocusChips({
  pack,
  items,
}: {
  pack: LanguagePack;
  items: NonNullable<WordbookBoards["focus"]>["items"];
}) {
  const t = useTranslations();

  return (
    <View
      accessibilityLabel={t("wordbook.focus.itemsLabel")}
      style={styles.chips}
    >
      {items.map(({ itemId, label }) => {
        const item = findItem(pack, itemId);

        return (
          item && (
            <View
              key={itemId}
              accessible
              accessibilityLabel={t(`wordbook.labels.${label}`)}
              style={styles.chip}
            >
              <LabelMeter label={label} size={7} />
              <LangText
                t={targetText(pack.meta.target, item)}
                style={styles.chipWord}
              />
            </View>
          )
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  chips: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  chip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    minHeight: 40,
    paddingLeft: 8,
    paddingRight: 10,
    paddingVertical: 2,
    backgroundColor: colors.white,
    borderWidth: 3,
    borderColor: colors.ink,
  },
  chipWord: { fontSize: 18, color: colors.ink },
});
