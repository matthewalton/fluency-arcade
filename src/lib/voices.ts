/**
 * Listening's voice: a plain function with no browser calls, so it can be
 * tested with `node --test`. `SpeechSynthesisVoice` fits `VoiceLike`.
 */

export interface VoiceLike {
  /** A BCP 47 tag such as "es-ES"; some browsers write "es_ES". */
  lang: string;
  /** Installed on the device rather than spoken by an online service. */
  localService: boolean;
}

const tagOf = (lang: string) => lang.replace(/_/g, "-").toLowerCase();
const primaryOf = (tag: string) => tag.split("-")[0];

/**
 * The voice that speaks the pack's target language (its `code`): an exact tag
 * first, else the same language in any region, a voice on the device before
 * an online one. Null when no voice speaks it.
 */
export function voiceFor<V extends VoiceLike>(
  voices: readonly V[],
  code: string,
): V | null {
  const wanted = tagOf(code);
  const speaks = voices.filter(
    (v) => primaryOf(tagOf(v.lang)) === primaryOf(wanted),
  );
  const rank = (v: V) =>
    (tagOf(v.lang) === wanted ? 0 : 2) + (v.localService ? 0 : 1);

  return speaks.toSorted((a, b) => rank(a) - rank(b)).at(0) ?? null;
}
