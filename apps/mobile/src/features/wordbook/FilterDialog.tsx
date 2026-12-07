import {
  isFiltering,
  NO_FILTERS,
} from "@fluency-arcade/core/features/wordbook/wordbookFilter";
import {
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useTranslations } from "use-intl";

import { PixelButton } from "@/components/ui/PixelButton";
import { BORDER, colors, fonts, pixelShadow } from "@/theme/theme";

import { FilterFields } from "./FilterFields";
import type { WordbookPlace } from "./Wordbook";

/**
 * ORDER AND FILTERS, the web's phone dialog: MISSED's ORDER (`showOrder`),
 * the Game and Difficulty filters, MISSED's When and Run, and CLEAR FILTERS
 * while anything narrows the list. Each choice applies at once; × or the
 * device's back closes it.
 */
export function FilterDialog({
  place,
  onPlace,
  tiers,
  showOrder,
  onClose,
}: {
  place: WordbookPlace;
  onPlace: (place: WordbookPlace) => void;
  tiers: readonly number[];
  showOrder: boolean;
  onClose: () => void;
}) {
  const t = useTranslations();
  const { filters } = place;

  return (
    <Modal transparent animationType="none" onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <View style={styles.dialog} accessibilityViewIsModal>
          <View style={styles.head}>
            <Text accessibilityRole="header" style={styles.title}>
              {t("wordbook.filtersTitle")}
            </Text>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={t("title.close")}
              onPress={onClose}
              style={styles.close}
            >
              <Text style={styles.closeMark}>×</Text>
            </Pressable>
          </View>
          <ScrollView contentContainerStyle={styles.body}>
            <FilterFields
              place={place}
              onPlace={onPlace}
              tiers={tiers}
              showOrder={showOrder}
            />
            {isFiltering(filters) && (
              <PixelButton
                variant="quiet"
                label={t("wordbook.clearFilters")}
                onPress={() => {
                  onPlace({ ...place, filters: NO_FILTERS });
                  onClose();
                }}
                style={styles.clear}
                labelStyle={styles.clearLabel}
              />
            )}
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    justifyContent: "center",
    padding: 16,
    backgroundColor: "rgba(42, 36, 64, 0.8)",
  },
  dialog: {
    maxHeight: "90%",
    backgroundColor: colors.board,
    borderWidth: BORDER,
    borderColor: colors.ink,
    boxShadow: pixelShadow(8),
  },
  head: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingLeft: 16,
    borderBottomWidth: 3,
    borderColor: colors.track,
  },
  title: {
    fontFamily: fonts.pixelBold,
    fontSize: 18,
    letterSpacing: 2,
    color: colors.ink,
  },
  close: {
    alignItems: "center",
    justifyContent: "center",
    width: 48,
    height: 48,
  },
  closeMark: { fontFamily: fonts.pixelBold, fontSize: 28, color: colors.ink },
  body: { gap: 18, padding: 16 },
  clear: { alignSelf: "flex-start", minHeight: 32, borderColor: colors.ink },
  clearLabel: { fontSize: 13, letterSpacing: 2, color: colors.ink },
});
