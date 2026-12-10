import {
  type ProviderId,
  PROVIDERS,
} from "@fluency-arcade/core/features/account/providers";
import { openBrowserAsync } from "expo-web-browser";
import { type ReactNode, useState } from "react";
import { ScrollView, StyleSheet, Text, View } from "react-native";
import { useTranslations } from "use-intl";

import { Screen } from "@/components/Screen";
import { PixelButton } from "@/components/ui/PixelButton";
import { colors, fonts } from "@/theme/theme";

import { API_URL, authClient } from "./authClient";
import { EmailSignIn } from "./EmailSignIn";

/** One of the consent line's links, which opens the web app's page in the browser sheet. */
const legalLink = (path: "/terms" | "/privacy") =>
  function LegalLink(chunks: ReactNode) {
    return (
      <Text
        accessibilityRole="link"
        onPress={() => void openBrowserAsync(`${API_URL}${path}`)}
        style={styles.link}
      >
        {chunks}
      </Text>
    );
  };

/** The consent line under the providers, with the Terms and the Privacy Policy linked. */
function Consent() {
  const t = useTranslations();

  return (
    <Text style={styles.consent}>
      {t.rich("legal.consent", {
        terms: legalLink("/terms"),
        privacy: legalLink("/privacy"),
      })}
    </Text>
  );
}

/**
 * Sign-in, the only screen a signed-out player reaches (the app has no
 * guests): one button per OAuth provider, a thin "or" line, the email and
 * password form (`EmailSignIn`) and the consent line. Apple shows
 * here even where the web hides it (`shownProviders`): the release app talks
 * to the live server, which has Apple set up, and a dev build against a local
 * server without Apple's keys shows a button that fails (accepted on #660). A provider's
 * page opens in the system browser sheet; once the session is in, the
 * protected routes open the first screen.
 */
export function SignIn() {
  const t = useTranslations();
  const [busy, setBusy] = useState<ProviderId | null>(null);
  const [failed, setFailed] = useState(false);

  const choose = async (provider: ProviderId) => {
    setBusy(provider);
    setFailed(false);

    try {
      const { error } = await authClient.signIn.social({
        provider,
        callbackURL: "/",
      });

      // Closing the browser sheet is no error: the player stays here.
      setFailed(error != null);
    } catch {
      // Offline, or the server can't be reached.
      setFailed(true);
    }

    setBusy(null);
  };

  return (
    <Screen>
      <ScrollView
        contentContainerStyle={styles.panel}
        keyboardShouldPersistTaps="handled"
        automaticallyAdjustKeyboardInsets
      >
        <Text accessibilityRole="header" style={styles.title}>
          {t("account.panelTitle")}
        </Text>
        <Text style={styles.body}>{t("account.appPanelBody")}</Text>
        <View style={styles.providers}>
          {PROVIDERS.map((p) => (
            <PixelButton
              key={p}
              label={t("account.continueWith", {
                provider: t(`account.providers.${p}`),
              }).toUpperCase()}
              disabled={busy != null}
              onPress={() => void choose(p)}
              labelStyle={styles.providerLabel}
            />
          ))}
        </View>
        {failed && (
          <Text accessibilityRole="alert" style={styles.error}>
            {t("account.signInFailed")}
          </Text>
        )}
        <View style={styles.or}>
          <View style={styles.orLine} />
          <Text style={styles.orText}>{t("account.email.or")}</Text>
          <View style={styles.orLine} />
        </View>
        <EmailSignIn />
        <Consent />
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  // Room for the buttons' shadows.
  panel: { gap: 18, paddingTop: 28, paddingRight: 8, paddingBottom: 24 },
  title: {
    fontFamily: fonts.pixelBold,
    fontSize: 34,
    letterSpacing: 3,
    color: colors.board,
  },
  body: { fontFamily: fonts.words, fontSize: 17, color: colors.board },
  providers: { gap: 14 },
  providerLabel: { fontSize: 18, letterSpacing: 1 },
  error: { fontFamily: fonts.words, fontSize: 16, color: colors.accent },
  or: { flexDirection: "row", alignItems: "center", gap: 12 },
  orLine: { flex: 1, height: 2, backgroundColor: colors.muted },
  orText: { fontFamily: fonts.pixel, fontSize: 14, color: colors.line },
  consent: { fontFamily: fonts.words, fontSize: 14, color: colors.line },
  link: { color: colors.player, textDecorationLine: "underline" },
});
