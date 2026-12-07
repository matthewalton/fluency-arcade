import {
  type ProviderId,
  PROVIDERS,
} from "@fluency-arcade/core/features/account/providers";
import { useRouter } from "expo-router";
import { openBrowserAsync } from "expo-web-browser";
import { type ReactNode, useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import { useTranslations } from "use-intl";

import { Screen } from "@/components/Screen";
import { PixelButton } from "@/components/ui/PixelButton";
import { colors, fonts } from "@/theme/theme";

import { API_URL, authClient } from "./authClient";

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
 * Sign-in: one button per OAuth provider, the same ones as the web's sign-in
 * panel, the consent line, and a way back to guest play. A provider's page
 * opens in the system browser sheet; signed in, the player is back on the hub.
 */
export function SignIn() {
  const t = useTranslations();
  const router = useRouter();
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
      // Closing the browser sheet is no error: the player is still a guest.
      const session = error ? null : await authClient.getSession();

      if (session?.data) {
        router.dismissTo("/");

        return;
      }

      setFailed(error != null);
    } catch {
      // Offline, or the server can't be reached.
      setFailed(true);
    }

    setBusy(null);
  };

  return (
    <Screen>
      <PixelButton
        variant="quiet"
        label={`< ${t("nav.back")}`}
        accessibilityLabel={t("nav.back")}
        onPress={() => router.back()}
        style={styles.back}
      />
      <View style={styles.panel}>
        <Text accessibilityRole="header" style={styles.title}>
          {t("account.panelTitle")}
        </Text>
        <Text style={styles.body}>{t("account.panelBody")}</Text>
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
        <Consent />
        <PixelButton
          variant="quiet"
          label={t("account.keepGuest")}
          onPress={() => router.back()}
        />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  back: { alignSelf: "flex-start", paddingHorizontal: 12 },
  // Room for the buttons' shadows.
  panel: { gap: 18, paddingTop: 28, paddingRight: 8 },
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
  consent: { fontFamily: fonts.words, fontSize: 14, color: colors.line },
  link: { color: colors.player, textDecorationLine: "underline" },
});
