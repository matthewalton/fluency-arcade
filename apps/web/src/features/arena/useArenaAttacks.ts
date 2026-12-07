import type { Phase } from "@fluency-arcade/core/game/types";
import { useEffect, useEffectEvent, useState } from "react";

import { playSound } from "@/features/sound/sound";
import type { SoundName } from "@/features/sound/soundBank";

import type { ArenaRoundView, ArenaView } from "./arena";
import { queueSlots } from "./arenaAttackShow";

/** How often the queue bar's countdown catches up with the server's clock. */
const TICK_MS = 200;
/** How long the band naming a landed attack stays over the challenge once it shows; the red frame stays all along. */
const LANDED_BAND_MS = 2_000;

/**
 * What the Arena screen shows of attacks (#515) as the server's clock runs:
 * the incoming queue's slots, whether your answer on screen is sending an
 * attack, the attacks that landed on your challenge, and whether the band
 * naming them is still up. Plays each attack's
 * sound once (ADR 0016).
 */
export function useArenaAttacks({
  view,
  current,
  phase,
  now,
}: {
  view: ArenaView;
  current: ArenaRoundView | null;
  phase: Phase;
  now: () => number;
}) {
  const [time, setTime] = useState(now);
  const tick = useEffectEvent(() => {
    setTime(now());
  });

  useEffect(() => {
    const timer = window.setInterval(tick, TICK_MS);

    return () => window.clearInterval(timer);
  }, []);

  // When this screen first showed the challenge: a slow trip can bring it
  // after it started, and the landed band still gets its time.
  const [seen, setSeen] = useState<{ n: number; at: number } | null>(null);

  if (phase === "playing" && current && seen?.n !== current.n) {
    setSeen({ n: current.n, at: time });
  }

  const right = phase === "resolving" && current?.result?.reason === "correct";
  const sending = right && current.sent != null;
  const landed =
    phase === "playing" || phase === "resolving"
      ? (current?.attacks ?? [])
      : [];
  const sound: SoundName | null = sending
    ? "attackSent"
    : right && current.blocked
      ? "attackBlocked"
      : phase === "playing" && landed.length > 0
        ? "attackLanded"
        : null;
  // One cue per challenge and event, so each sound plays once.
  const cue = sound && current ? `${sound}:${String(current.n)}` : null;
  const play = useEffectEvent(() => {
    if (sound) {
      playSound(sound);
    }
  });

  useEffect(() => {
    if (cue) {
      play();
    }
  }, [cue]);

  return {
    slots: queueSlots(view.incoming, time),
    sending,
    landed,
    landedBand:
      phase === "playing" &&
      current != null &&
      seen?.n === current.n &&
      time - Math.max(current.startsAt, seen.at) < LANDED_BAND_MS,
  };
}
