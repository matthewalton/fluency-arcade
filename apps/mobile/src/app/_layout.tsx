import { Jua_400Regular } from "@expo-google-fonts/jua/400Regular";
import { PixelifySans_400Regular } from "@expo-google-fonts/pixelify-sans/400Regular";
import { PixelifySans_700Bold } from "@expo-google-fonts/pixelify-sans/700Bold";
import { en } from "@fluency-arcade/core/i18n/en";
import {
  focusManager,
  QueryClient,
  QueryClientProvider,
} from "@tanstack/react-query";
import { useFonts } from "expo-font";
import { Stack } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import { StatusBar } from "expo-status-bar";
import { Suspense, useEffect } from "react";
import { AppState } from "react-native";
import { IntlProvider } from "use-intl";

import { SettingsProvider } from "@/features/settings/SettingsProvider";
import { colors } from "@/theme/theme";

// Hermes has no Intl.PluralRules, which use-intl needs for the shared ICU
// plural messages ("# ITEMS", "Due again in # days"): the polyfill adds it,
// with English, the only interface language (ADR 0023). Matt approved it
// (2026-12-08). Formatters are made at render, after every import has run.
import "@formatjs/intl-pluralrules/polyfill.js";
import "@formatjs/intl-pluralrules/locale-data/en.js";

// The splash screen stays up until the fonts and the remembered settings are in.
void SplashScreen.preventAutoHideAsync();

/** Keeps what the app reads of a signed-in account (its best score, game over's reads, its daily status). */
const queryClient = new QueryClient();

/** Hides the splash screen once the first screen is drawn. */
function Ready() {
  useEffect(() => {
    SplashScreen.hide();
  }, []);

  return null;
}

/**
 * The app's frame: the two fonts, the English interface text (ADR 0023), the
 * remembered settings, what is read of a signed-in account, and the screens, which change with no slide
 * (pixel style: no smooth motion).
 */
export default function RootLayout() {
  const [fontsLoaded] = useFonts({
    PixelifySans_400Regular,
    PixelifySans_700Bold,
    Jua_400Regular,
  });

  // The app back in front counts as focus, as TanStack Query's React Native
  // guide wires it: reads that may have changed (the daily status, after a
  // daily played on the web) are read again.
  useEffect(() => {
    const listener = AppState.addEventListener("change", (status) => {
      focusManager.setFocused(status === "active");
    });

    return () => listener.remove();
  }, []);

  if (!fontsLoaded) {
    return null;
  }

  return (
    <IntlProvider locale="en" messages={en} timeZone="UTC">
      <StatusBar style="light" />
      <Suspense fallback={null}>
        <QueryClientProvider client={queryClient}>
          <SettingsProvider>
            <Ready />
            <Stack
              screenOptions={{
                headerShown: false,
                animation: "none",
                contentStyle: { backgroundColor: colors.screen },
              }}
            />
          </SettingsProvider>
        </QueryClientProvider>
      </Suspense>
    </IntlProvider>
  );
}
