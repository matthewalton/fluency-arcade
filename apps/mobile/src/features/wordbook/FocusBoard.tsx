import { PRACTICE_MIN_MISSED } from "@fluency-arcade/core/config/game";
import {
  focusKindName,
  focusPractice,
} from "@fluency-arcade/core/features/wordbook/focusKindName";
import type { WordbookBoards } from "@fluency-arcade/core/features/wordbook/wordbook";
import { wayOf } from "@fluency-arcade/core/game/minigames/shared/ids";
import type { LanguagePack } from "@fluency-arcade/core/packs/types";
import { useRouter } from "expo-router";
import type { ReactNode } from "react";
import { StyleSheet, Text, View } from "react-native";
import { useTranslations } from "use-intl";

import { PixelArt } from "@/components/ui/PixelArt";
import { PixelButton } from "@/components/ui/PixelButton";
import { colors, pixelShadow } from "@/theme/theme";

import { boardStyles } from "./boardStyles";
import { FocusChips } from "./FocusChips";

/** PRACTISE's 4 × 7 play mark, the web's. */
const PLAY_ROWS = [
  "1000",
  "1100",
  "1110",
  "1111",
  "1110",
  "1100",
  "1000",
] as const;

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
        <PixelButton
          label={t("wordbook.play")}
          onPress={() => router.push("/play")}
          style={styles.action}
          labelStyle={styles.actionLabel}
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
      <PixelButton
        label={t("wordbook.focus.practise")}
        icon={<PixelArt rows={PLAY_ROWS} px={2} color={colors.ink} />}
        style={styles.action}
        labelStyle={styles.actionLabel}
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
  weak: { gap: 2 },
  // The board's smaller gold action: 44 high, ink shadow.
  action: {
    alignSelf: "flex-start",
    height: 44,
    paddingHorizontal: 22,
    paddingVertical: 0,
    boxShadow: pixelShadow(4, colors.ink),
  },
  actionLabel: { fontSize: 16 },
});
