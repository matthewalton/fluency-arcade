import type { VoiceLike } from "@fluency-arcade/core/features/sound/voices";
import type { Voice } from "expo-speech";

/** A device voice as core's voice rules read it, with the identifier expo-speech speaks with. */
export interface DeviceVoice extends VoiceLike {
  identifier: string;
}

/**
 * Reads one of expo-speech's voices as core's `VoiceLike`. An iPhone's
 * identifier carries its quality ("com.apple.voice.premium.ko-KR.Yuna"), as
 * a browser's `voiceURI` does; an Android voice that needs the internet says
 * so in its identifier ("ko-kr-x-ism-network").
 */
export function toVoiceLike({
  identifier,
  name,
  language,
}: Pick<Voice, "identifier" | "name" | "language">): DeviceVoice {
  return {
    identifier,
    lang: language,
    localService: !identifier.endsWith("-network"),
    name,
    voiceURI: identifier,
  };
}
