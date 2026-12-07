/**
 * Renders core's note table to the app's bundled sound files (ADR 0016), one
 * 16-bit mono WAV per sound in `assets/sounds/`, the way the web's synth
 * plays it: each voice's oscillator or noise burst through its envelope,
 * summed at the master level. Run it by hand after changing the table, and
 * commit the files:
 *
 *   pnpm --filter @fluency-arcade/mobile sounds
 */
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";

import {
  ENVELOPE,
  fillNoise,
  SOUND_NAMES,
  soundLength,
  SOUNDS,
  type Voice,
} from "@fluency-arcade/core/features/sound/soundBank";

const RATE = 44_100;
const DIR = join(import.meta.dirname, "../assets/sounds");

const noise = new Float32Array(Math.round(ENVELOPE.noiseS * RATE));

fillNoise(noise);

/** The voice's gain at `t` seconds: a linear rise, a hold, then an exponential fall to near silence at its end. */
function envelope(voice: Voice, t: number): number {
  const start = voice.start / 1000;
  const end = start + voice.length / 1000;
  const peak = start + ENVELOPE.attackS;
  const fall = Math.max(peak, end - ENVELOPE.releaseS);

  if (t < start || t >= end) {
    return 0;
  }

  if (t < peak) {
    return (voice.level * (t - start)) / ENVELOPE.attackS;
  }

  if (t < fall) {
    return voice.level;
  }

  return (
    voice.level * (ENVELOPE.silent / voice.level) ** ((t - fall) / (end - fall))
  );
}

/** Adds one voice into the sound's samples. */
function addVoice(out: Float32Array, voice: Voice) {
  const from = Math.round((voice.start / 1000) * RATE);
  const length = Math.round((voice.length / 1000) * RATE);
  let phase = 0;

  for (let i = 0; i < length && from + i < out.length; i++) {
    const gain = envelope(voice, (from + i) / RATE);
    let wave: number;

    if (voice.wave === "noise") {
      wave = noise[i] ?? 0;
    } else {
      const freq =
        voice.freq +
        ((voice.slideTo ?? voice.freq) - voice.freq) * (i / length);

      phase = (phase + freq / RATE) % 1;
      wave =
        voice.wave === "square"
          ? phase < 0.5
            ? 1
            : -1
          : 1 - 4 * Math.abs(phase - 0.5);
    }

    out[from + i] = (out[from + i] ?? 0) + gain * wave;
  }
}

/** The samples as a 16-bit mono PCM WAV file. */
function wav(samples: Float32Array): Buffer {
  const file = Buffer.alloc(44 + samples.length * 2);

  file.write("RIFF", 0, "ascii");
  file.writeUInt32LE(36 + samples.length * 2, 4);
  file.write("WAVEfmt ", 8, "ascii");
  file.writeUInt32LE(16, 16);
  file.writeUInt16LE(1, 20);
  file.writeUInt16LE(1, 22);
  file.writeUInt32LE(RATE, 24);
  file.writeUInt32LE(RATE * 2, 28);
  file.writeUInt16LE(2, 32);
  file.writeUInt16LE(16, 34);
  file.write("data", 36, "ascii");
  file.writeUInt32LE(samples.length * 2, 40);
  samples.forEach((x, i) => {
    const clipped = Math.max(-1, Math.min(1, x * ENVELOPE.masterLevel));

    file.writeInt16LE(Math.round(clipped * 32_767), 44 + i * 2);
  });

  return file;
}

mkdirSync(DIR, { recursive: true });

for (const name of SOUND_NAMES) {
  const samples = new Float32Array(
    Math.round((soundLength(name) / 1000) * RATE),
  );

  for (const voice of SOUNDS[name]) {
    addVoice(samples, voice);
  }

  writeFileSync(join(DIR, `${name}.wav`), wav(samples));
  console.log(`${name}.wav  ${soundLength(name)} ms`);
}
