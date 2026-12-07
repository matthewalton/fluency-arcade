/**
 * Listening's voice: plain functions with no browser or device calls, so they
 * can be tested with `node --test`. The browser's `SpeechSynthesisVoice` fits
 * `VoiceLike`; the mobile app maps the device's voices onto it.
 */
import type { LanguageInfo } from "../../packs/types.ts";

/** A voice the pack names for its language: Apple's, Windows' or Google's, female or male. */
type PreferredVoice = NonNullable<LanguageInfo["voices"]>[number];

export interface VoiceLike {
  /** A BCP 47 tag such as "es-ES"; some browsers write "es_ES". */
  lang: string;
  /** Installed on the device rather than spoken by an online service. */
  localService: boolean;
  /** As the device names it: "Yuna", "Yuna (Enhanced)", "Eddy (Korean (South Korea))". */
  name: string;
  /** Apple's carries the quality: "com.apple.voice.premium.ko-KR.Yuna". */
  voiceURI?: string;
}

/**
 * Apple's novelty voices, offered in many languages on macOS and iOS. They
 * sound robotic or comic, so they are a last resort.
 */
const NOVELTY_VOICES: readonly string[] = [
  "Eddy",
  "Flo",
  "Grandma",
  "Grandpa",
  "Reed",
  "Rocko",
  "Sandy",
  "Shelley",
];

const tagOf = (lang: string) => lang.replace(/_/g, "-").toLowerCase();
const primaryOf = (tag: string) => tag.split("-")[0];
/** The voice's own name, without its quality or language: "Yuna (Premium)" is Yuna. */
const baseName = (v: VoiceLike) => v.name.split(" (")[0].trim();

/** Premium before Enhanced before the default download of the same voice. */
function qualityRank(v: VoiceLike): number {
  const said = `${v.name} ${v.voiceURI ?? ""}`.toLowerCase();

  if (said.includes("premium")) {
    return 0;
  }

  return said.includes("enhanced") ? 1 : 2;
}

/** The listed voice a device voice is, by its name containing it ("Microsoft SunHi Online (Natural)" is SunHi); -1 if none. */
const listedIndex = (v: VoiceLike, preferred: readonly PreferredVoice[]) =>
  preferred.findIndex((p) => v.name.includes(p.name));

/**
 * The voices that speak the pack's target language (its `code`), best first:
 * the pack's `preferred` voices in its order, then unlisted Windows Natural
 * and Google voices, then any other voice, then Apple's novelty voices; within
 * those, Premium before Enhanced before the default, an exact language tag,
 * and a voice on the device before an online one.
 */
function rankedVoices<V extends VoiceLike>(
  voices: readonly V[],
  code: string,
  preferred: readonly PreferredVoice[],
): V[] {
  const wanted = tagOf(code);
  const kind = (v: V) => {
    const at = listedIndex(v, preferred);

    if (at >= 0) {
      return at;
    }

    if (v.name.includes("Natural") || v.name.includes("Google")) {
      return preferred.length;
    }

    return preferred.length + (NOVELTY_VOICES.includes(baseName(v)) ? 2 : 1);
  };
  const rank = (v: V) => [
    kind(v),
    qualityRank(v),
    tagOf(v.lang) === wanted ? 0 : 1,
    v.localService ? 0 : 1,
  ];
  const before = (a: V, b: V) => {
    const ra = rank(a);
    const rb = rank(b);
    const i = ra.findIndex((x, n) => x !== rb[n]);

    return i < 0 ? 0 : (ra[i] ?? 0) - (rb[i] ?? 0);
  };

  // `filter` makes a new array, so `sort` leaves the device's list alone
  // (React Native's Hermes has no `toSorted`).
  return voices
    .filter((v) => primaryOf(tagOf(v.lang)) === primaryOf(wanted))
    .sort(before);
}

/** The best voice for the language, whatever it is; null when none speaks it. */
export function voiceFor<V extends VoiceLike>(
  voices: readonly V[],
  code: string,
  preferred: readonly PreferredVoice[] = [],
): V | null {
  return rankedVoices(voices, code, preferred).at(0) ?? null;
}

/** The best female and the best male voice among the pack's listed voices; null for a side with none. */
export function voicePair<V extends VoiceLike>(
  voices: readonly V[],
  code: string,
  preferred: readonly PreferredVoice[],
): Record<PreferredVoice["gender"], V | null> {
  const ranked = rankedVoices(voices, code, preferred);
  const best = (gender: PreferredVoice["gender"]) =>
    ranked.find(
      (v) => preferred[listedIndex(v, preferred)]?.gender === gender,
    ) ?? null;

  return { female: best("female"), male: best("male") };
}

/**
 * The voice for one word: the best female or the best male voice, at random
 * when both exist (`random` returns 0 to 1), else the one there is, else the
 * best voice of the language.
 */
export function voiceForWord<V extends VoiceLike>(
  voices: readonly V[],
  code: string,
  preferred: readonly PreferredVoice[],
  random: () => number = Math.random,
): V | null {
  const { female, male } = voicePair(voices, code, preferred);

  if (female && male) {
    return random() < 0.5 ? female : male;
  }

  return female ?? male ?? voiceFor(voices, code, preferred);
}
