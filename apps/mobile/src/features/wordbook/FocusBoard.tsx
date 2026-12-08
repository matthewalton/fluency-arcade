import { PRACTICE_MIN_MISSED } from "@fluency-arcade/core/config/game";
import {
  focusKindName,
  focusPractice,
} from "@fluency-arcade/core/features/wordbook/focusKindName";
import type { WordbookBoards } from "@fluency-arcade/core/features/wordbook/wordbook";
import { wayOf } from "@fluency-arcade/core/game/minigames/shared/ids";
import { targetText } from "@fluency-arcade/core/game/types";
import { findItem } from "@fluency-arcade/core/packs/index";
import type { LanguagePack } from "@fluency-arcade/core/packs/types";
import { useRouter } from "expo-router";
import type { ReactNode } from "react";
import { StyleSheet, Text, View } from "react-native";
import { useTranslations } from "use-intl";

import { LangText } from "@/components/LangText";
import { colors } from "@/theme/theme";

import { boardStyles } from "./boardStyles";
import { GoldAction } from "./GoldAction";
import { LabelMeter } from "./LabelMeter";

/**
 * FOCUS TODAY (board Wb52Focus, box): the focus items with their label
 * meters, the weak spot when there is one, and PRACTISE, which starts a
 * practice duel over exactly those items in their way. It needs
 * `PRACTICE_MIN_MISSED` items; with fewer it stays, disabled, its name
 * saying why. With nothing DUE or LEARNING: a line and PLAY.
 */
export function FocusBoard({
  pack,
  focus,
  weak,
}: Pick<WordbookBoards, "focus" | "weak"> & { pack: LanguagePack }) {
  const t = useTranslations();
  const router = useRouter();

  if (!focus) {
    return (
      <FocusFrame>
        <Text style={boardStyles.text}>{t("wordbook.focus.nothing")}</Text>
        <GoldAction
          label={t("wordbook.play")}
          onPress={() => router.push("/play")}
        />
      </FocusFrame>
    );
  }

  const ids = focus.items.map((i) => i.itemId);
  const n = ids.length;
  const practice = focusPractice(focus.kind);
  const way =
    practice === "matching-pairs"
      ? { minigame: practice, direction: null }
      : wayOf(practice);

  return (
    <FocusFrame count={t("wordbook.focus.count", { n })}>
      <FocusChips pack={pack} items={focus.items} />
      {weak && (
        <View style={styles.weak}>
          <Text style={boardStyles.caption}>
            {t("wordbook.focus.weakTitle")}
          </Text>
          <Text style={boardStyles.text}>
            {t("wordbook.focus.weakLine", {
              kind: focusKindName(weak.kind, pack, t),
              right: Math.round(weak.right * 100),
              rest: Math.round(weak.rest * 100),
            })}
          </Text>
        </View>
      )}
      <GoldAction
        label={t("wordbook.focus.practise")}
        icon
        disabled={n < PRACTICE_MIN_MISSED}
        accessibilityLabel={
          n < PRACTICE_MIN_MISSED
            ? t("wordbook.focus.practiseTooFew", {
                n: PRACTICE_MIN_MISSED,
                count: n,
              })
            : t("wordbook.focus.practiseAria", { n })
        }
        onPress={() =>
          router.push({
            pathname: "/play/[minigame]",
            params: {
              minigame: way.minigame,
              practice: ids.join(" "),
              ...(way.direction && { direction: way.direction }),
            },
          })
        }
      />
    </FocusFrame>
  );
}

/** The focus items, each with its label's meter (read as its label) and its word. */
function FocusChips({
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

/** The board's frame and heading, with the item count when there are items. */
function FocusFrame({
  count,
  children,
}: {
  count?: string;
  children: ReactNode;
}) {
  const t = useTranslations();

  return (
    <View style={boardStyles.board}>
      <View style={boardStyles.head}>
        <Text accessibilityRole="header" style={boardStyles.title}>
          {t("wordbook.focus.title")}
        </Text>
        {count && <Text style={boardStyles.since}>{count}</Text>}
      </View>
      {children}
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
  weak: { gap: 2 },
});
