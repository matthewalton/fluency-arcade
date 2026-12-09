import type { Href } from "expo-router";

/** The part of Expo Router's router BACK uses. */
type BackRouter = {
  canGoBack: () => boolean;
  back: () => void;
  dismissTo: (href: Href) => void;
};

/**
 * BACK: the screen the player came from, so it goes where the swipe back
 * and Android's back button go. When the app opened straight onto this
 * screen there is none, so it goes to the screen's `parent` instead.
 */
export function goBack(router: BackRouter, parent: Href) {
  if (router.canGoBack()) {
    router.back();
  } else {
    router.dismissTo(parent);
  }
}
