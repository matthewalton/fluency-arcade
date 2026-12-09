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

import { authClient } from "@/features/account/authClient";
import { SettingsProvider } from "@/features/settings/SettingsProvider";
import { colors } from "@/theme/theme";

// Hermes has no Intl.PluralRules, which use-intl needs for the shared ICU
// plural messages ("# ITEMS", "Due again in # days"): the polyfill adds it,
// with English, the only interface language (ADR 0023). Matt approved it
// (2026-12-08). Formatters are made at render, after every import has run.
import "@formatjs/intl-pluralrules/polyfill.js";
import "@formatjs/intl-pluralrules/locale-data/en.js";

// The splash screen stays up until the fonts, the remembered settings and the stored session are in.
void SplashScreen.preventAutoHideAsync();

/** Keeps what the app reads of the account (its best score, game over's reads, its daily status). */
const queryClient = new QueryClient();

/** A screen with a game running: no swipe back. */
const GAME = { gestureEnabled: false };

/** Hides the splash screen once the first screen is drawn. */
function Ready() {
  useEffect(() => {
    SplashScreen.hide();
  }, []);

  return null;
}

/**
 * The screens: a signed-out player reaches
 * only sign-in, and a signed-in one every other screen (ADR 0008: the app
 * has no guests). Expo Router's protected routes send a player to the
 * screens they may see as the session changes, and drop the others from the
 * back stack, so signing out can't go back to the hub. A new screen goes in
 * the signed-in list. The stack is always drawn, as Expo Router's
 * authentication guide does: only the splash waits for the first read of
 * the stored session, so a later read (the app back in front) never
 * redraws the screens.
 *
 * Every way back (the on-screen BACK, the swipe from the left edge,
 * Android's back button) pops one screen. Screens with a game running turn
 * the swipe off, so a stray swipe can't quit it; BACK and Android's back
 * button still leave.
 */
function Screens() {
  const { data, isPending } = authClient.useSession();
  const signedIn = data != null;

  return (
    <>
      {!isPending && <Ready />}
      <Stack
        screenOptions={{
          headerShown: false,
          animation: "none",
          contentStyle: { backgroundColor: colors.screen },
        }}
      >
        <Stack.Protected guard={signedIn}>
          <Stack.Screen name="index" />
          <Stack.Screen name="language" />
          <Stack.Screen name="single-player" />
          <Stack.Screen name="play/index" />
          <Stack.Screen name="play/[minigame]" options={GAME} />
          <Stack.Screen name="wordbies" options={GAME} />
          <Stack.Screen name="gauntlet" options={GAME} />
          <Stack.Screen name="leaderboard" />
          <Stack.Screen name="daily" options={GAME} />
          <Stack.Screen name="multiplayer" />
          <Stack.Screen name="versus/index" />
          <Stack.Screen name="versus/[code]" options={GAME} />
          <Stack.Screen name="wordbook" />
        </Stack.Protected>
        <Stack.Protected guard={!signedIn}>
          <Stack.Screen name="sign-in" />
        </Stack.Protected>
      </Stack>
    </>
  );
}

/**
 * The app's frame: the two fonts, the English interface text (ADR 0023), the
 * remembered settings, what is read of the account, and the screens, which change with no slide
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
            <Screens />
          </SettingsProvider>
        </QueryClientProvider>
      </Suspense>
    </IntlProvider>
  );
}
