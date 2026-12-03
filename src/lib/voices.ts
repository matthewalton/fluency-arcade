/**
 * Listening's voice: a plain function with no browser calls, so it can be
 * tested with `node --test`. `SpeechSynthesisVoice` fits `VoiceLike`.
 */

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

/**
 * The voice that speaks the pack's target language (its `code`). In order:
 * the pack's `preferred` voices (best first), then any other voice that isn't
 * a novelty voice, then a novelty voice; within those, Premium before Enhanced
 * before the default, an exact language tag, and a voice on the device before
 * an online one. Null when no voice speaks the language.
 */
export function voiceFor<V extends VoiceLike>(
  voices: readonly V[],
  code: string,
  preferred: readonly string[] = [],
): V | null {
  const wanted = tagOf(code);
  const speaks = voices.filter(
    (v) => primaryOf(tagOf(v.lang)) === primaryOf(wanted),
  );
  const kind = (v: V) => {
    const at = preferred.indexOf(baseName(v));

    if (at >= 0) {
      return at;
    }

    return preferred.length + (NOVELTY_VOICES.includes(baseName(v)) ? 1 : 0);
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

  return speaks.toSorted(before).at(0) ?? null;
}
