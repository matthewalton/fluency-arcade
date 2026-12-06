import { useEffect } from "react";
import { AccessibilityInfo, Platform } from "react-native";

/**
 * Says `text` through VoiceOver when it appears or changes. Android reads a
 * changed `accessibilityLiveRegion` by itself; iOS has no live regions, so the
 * same text is announced here.
 */
export function useAnnounce(text: string | undefined) {
  useEffect(() => {
    if (Platform.OS === "ios" && text) {
      AccessibilityInfo.announceForAccessibility(text);
    }
  }, [text]);
}
