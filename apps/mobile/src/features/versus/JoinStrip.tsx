import { VERSUS } from "@fluency-arcade/core/config/game";
import { cleanCode } from "@fluency-arcade/core/features/versus/versus";
import { useState } from "react";
import { StyleSheet, Text, TextInput, View } from "react-native";
import { useTranslations } from "use-intl";

import { PixelButton } from "@/components/ui/PixelButton";
import { BORDER, colors, fonts } from "@/theme/theme";

/** JOIN with a room code: the dark strip under the Versus page's settings panel. */
export function JoinStrip({
  busy,
  onJoin,
  onEdit,
}: {
  busy: boolean;
  onJoin: (code: string) => void;
  /** The code changed: the last error no longer applies. */
  onEdit: () => void;
}) {
  const t = useTranslations();
  const [code, setCode] = useState("");

  return (
    <View style={styles.join}>
      <Text accessibilityRole="header" style={styles.title}>
        {t("versus.joinTitle")}
      </Text>
      <TextInput
        accessibilityLabel={t("versus.codeLabel")}
        value={code}
        onChangeText={(text) => {
          setCode(cleanCode(text));
          onEdit();
        }}
        placeholder={t("versus.codePlaceholder")}
        placeholderTextColor="#8a7fa6"
        maxLength={VERSUS.codeLength}
        autoCapitalize="characters"
        autoComplete="off"
        autoCorrect={false}
        spellCheck={false}
        returnKeyType="go"
        onSubmitEditing={() => onJoin(code)}
        style={styles.code}
      />
      <PixelButton
        label={busy ? t("versus.working") : t("versus.joinButton")}
        disabled={busy || code.length === 0}
        onPress={() => onJoin(code)}
        style={styles.button}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  join: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingVertical: 10,
    paddingRight: 10,
    paddingLeft: 14,
    marginRight: 8,
    backgroundColor: colors.tile,
    borderWidth: BORDER,
    borderColor: colors.muted,
  },
  title: {
    fontFamily: fonts.pixelBold,
    fontSize: 15,
    letterSpacing: 2,
    color: colors.board,
  },
  // A room code is read by eye, so it's in the words font.
  code: {
    flex: 1,
    minWidth: 0,
    minHeight: 44,
    paddingHorizontal: 12,
    fontFamily: fonts.words,
    fontSize: 22,
    letterSpacing: 7,
    color: colors.ink,
    backgroundColor: colors.white,
    borderWidth: BORDER,
    borderColor: colors.ink,
  },
  button: { minHeight: 44 },
});
