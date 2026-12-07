import type { SoundName } from "@fluency-arcade/core/features/sound/soundBank";
import type { Phase } from "@fluency-arcade/core/game/types";
import { useEffect, useEffectEvent, useState } from "react";

import { playSound } from "@/features/sound/sound";

import type { ArenaRoundView, ArenaView } from "./arena";
import { queueBusy, queueSlots } from "./arenaAttackShow";

/** How often the queue bar's countdown and the landed band catch up with the server's clock, while either shows. */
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
  // When this screen first showed the challenge: a slow trip can bring it
  // after it started, and the landed band still gets its time.
  const [seen, setSeen] = useState<{ n: number; at: number } | null>(null);
  const landed =
    phase === "playing" || phase === "resolving"
      ? (current?.attacks ?? [])
      : [];
  const bandUp = (at: number) =>
    phase === "playing" &&
    current != null &&
    seen?.n === current.n &&
    at - Math.max(current.startsAt, seen.at) < LANDED_BAND_MS;
  // The clock runs only while the queue bar or the landed band has
  // something to show.
  const ticking =
    queueBusy(view.incoming, time) ||
    (phase === "playing" &&
      landed.length > 0 &&
      (seen?.n !== current?.n || bandUp(time)));
  const tick = useEffectEvent(() => {
    const at = now();

    setTime(at);

    if (current && seen?.n !== current.n) {
      setSeen({ n: current.n, at });
    }
  });

  useEffect(() => {
    if (!ticking) {
      return;
    }

    // Catch up at once (the clock may have stopped long ago), then keep up.
    const first = window.setTimeout(tick, 0);
    const timer = window.setInterval(tick, TICK_MS);

    return () => {
      window.clearTimeout(first);
      window.clearInterval(timer);
    };
  }, [ticking]);

  const right = phase === "resolving" && current?.result?.reason === "correct";
  const sending = right && current.sent != null;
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
    landedBand: landed.length > 0 && bandUp(time),
  };
}
