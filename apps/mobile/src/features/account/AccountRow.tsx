import { useQueryClient } from "@tanstack/react-query";
import { useRouter } from "expo-router";
import { useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import { useTranslations } from "use-intl";

import { PixelButton } from "@/components/ui/PixelButton";
import { BORDER, colors, fonts } from "@/theme/theme";

import { authClient } from "./authClient";

/**
 * The hub's account entry: SIGN IN for a guest, or the account's username
 * with SIGN OUT. The account's other options stay on the web for now.
 */
export function AccountRow() {
  const t = useTranslations();
  const router = useRouter();
  const queryClient = useQueryClient();
  const { data, isPending } = authClient.useSession();
  const [signOutFailed, setSignOutFailed] = useState(false);

  // The stored session isn't read yet: the row keeps its height, so nothing jumps.
  if (isPending) {
    return <View style={styles.row} />;
  }

  if (!data) {
    return (
      <View style={styles.row}>
        <PixelButton
          variant="quiet"
          label={t("account.signIn")}
          accessibilityLabel={t("account.signInAria")}
          onPress={() => router.push("/sign-in")}
          style={styles.end}
        />
      </View>
    );
  }

  const name = data.user.username ?? data.user.name;

  const signOut = async () => {
    try {
      // Better Auth reports a refused sign-out in `error`, not by throwing.
      const { error } = await authClient.signOut();

      setSignOutFailed(error != null);

      if (!error) {
        // Nothing the account read stays in the app.
        queryClient.clear();
      }
    } catch {
      // Offline: still signed in, and the row says so.
      setSignOutFailed(true);
    }
  };

  return (
    <>
      <View style={styles.row}>
        <View
          accessible
          accessibilityLabel={t("account.accountAria", { name })}
          style={styles.account}
        >
          <Text style={styles.initial}>
            {(Array.from(name).at(0) ?? "").toUpperCase()}
          </Text>
          <Text numberOfLines={1} style={styles.name}>
            {name}
          </Text>
        </View>
        <PixelButton
          variant="quiet"
          label={t("account.signOut")}
          onPress={() => void signOut()}
        />
      </View>
      {signOutFailed && (
        <Text accessibilityRole="alert" style={styles.error}>
          {t("account.signOutFailed")}
        </Text>
      )}
    </>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    minHeight: 44,
    marginTop: 12,
    // Clear of the scroll bar's edge, like the hub's cards.
    marginRight: 8,
  },
  end: { marginLeft: "auto" },
  account: { flex: 1, flexDirection: "row", alignItems: "center", gap: 10 },
  // The account's initial on a teal square, as the web's account chip draws it.
  initial: {
    width: 36,
    height: 36,
    fontFamily: fonts.pixelBold,
    fontSize: 22,
    lineHeight: 36 - 2 * BORDER,
    textAlign: "center",
    color: colors.ink,
    backgroundColor: colors.player,
    borderWidth: BORDER,
    borderColor: colors.ink,
  },
  name: {
    flexShrink: 1,
    fontFamily: fonts.pixelBold,
    fontSize: 18,
    letterSpacing: 1,
    color: colors.board,
  },
  error: { fontFamily: fonts.words, fontSize: 15, color: colors.accent },
});
