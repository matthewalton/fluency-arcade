import { langText } from "@fluency-arcade/core/game/types";
import { getPackShell } from "@fluency-arcade/core/packs/index";
import { useQueryClient } from "@tanstack/react-query";
import { useRouter } from "expo-router";
import { useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { useTranslations } from "use-intl";

import { LangText } from "@/components/LangText";
import { colors, fonts } from "@/theme/theme";

import { AccountInitial } from "./AccountInitial";
import { authClient } from "./authClient";
import { menuStyles } from "./menuStyles";
import { SoundMenuRow } from "./SoundMenuRow";

/**
 * The hub corner's menu (round 54, option B, R54BApp): the account's name,
 * SOUND with its OFF / ON switch, LANGUAGE with the chosen language, then
 * SIGN OUT. SOUND leaves the menu open so the player sees the switch
 * change; LANGUAGE closes it, and signing out lands on sign-in.
 */
export function AccountMenu({
  name,
  packId,
  onClose,
}: {
  name: string;
  packId: string;
  onClose: () => void;
}) {
  const t = useTranslations();
  const router = useRouter();
  const queryClient = useQueryClient();
  const [signOutFailed, setSignOutFailed] = useState(false);

  const openLanguage = () => {
    onClose();
    router.push("/language");
  };

  const signOut = async () => {
    try {
      // Better Auth reports a refused sign-out in `error`, not by throwing.
      const { error } = await authClient.signOut();

      setSignOutFailed(error != null);

      if (!error) {
        // Nothing the account read stays in the app. The protected routes
        // open sign-in and drop the hub from the back stack.
        queryClient.clear();
        onClose();
      }
    } catch {
      // Offline: still signed in, and the menu says so.
      setSignOutFailed(true);
    }
  };

  return (
    <>
      <View style={styles.head}>
        <AccountInitial name={name} />
        <Text numberOfLines={1} style={styles.name}>
          {name.toUpperCase()}
        </Text>
      </View>
      <SoundMenuRow />
      <LanguageRow packId={packId} onPress={openLanguage} />
      {signOutFailed && (
        <Text accessibilityRole="alert" style={styles.error}>
          {t("account.signOutFailed")}
        </Text>
      )}
      <Pressable
        accessibilityRole="button"
        onPress={() => void signOut()}
        style={[menuStyles.row, styles.last]}
      >
        <Text style={[menuStyles.rowName, styles.signOut]}>
          {t("account.signOut")}
        </Text>
      </Pressable>
    </>
  );
}

/** LANGUAGE and the chosen language's own name: opens the language step. */
function LanguageRow({
  packId,
  onPress,
}: {
  packId: string;
  onPress: () => void;
}) {
  const t = useTranslations();
  const { target } = getPackShell(packId).meta;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${t("account.menu.language")}: ${target.name}`}
      onPress={onPress}
      style={menuStyles.row}
    >
      <View style={styles.dot} />
      <Text style={[menuStyles.rowName, menuStyles.grow]}>
        {t("account.menu.language")}
      </Text>
      <LangText
        t={langText(target, target.nativeName)}
        numberOfLines={1}
        style={styles.language}
      />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  head: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingTop: 4,
    paddingHorizontal: 8,
    paddingBottom: 10,
    borderBottomWidth: 2,
    borderBottomColor: colors.line,
  },
  name: {
    flexShrink: 1,
    fontFamily: fonts.pixelBold,
    fontSize: 17,
    letterSpacing: 2,
    color: colors.ink,
  },
  // LANGUAGE's yellow square, as the web menu's rows mark their area.
  dot: { width: 12, height: 12, backgroundColor: colors.accent },
  language: {
    flexShrink: 1,
    fontSize: 15,
    color: colors.muted,
  },
  last: {
    minHeight: 46,
    marginTop: 4,
    borderTopWidth: 2,
    borderTopColor: colors.line,
  },
  signOut: { color: colors.badInk },
  error: {
    paddingHorizontal: 8,
    fontFamily: fonts.words,
    fontSize: 15,
    color: colors.badInk,
  },
});
