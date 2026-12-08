import { useSyncExternalStore } from "react";

import { useReduceMotion } from "./useReduceMotion";

/** Half a blink: shown for this long, then hidden for as long (the web's `steps(1)` blink over a second). */
const HALF_MS = 500;

function subscribe(onTick: () => void) {
  const id = setInterval(onTick, HALF_MS);

  return () => clearInterval(id);
}

const shownNow = () => Math.floor(Date.now() / HALF_MS) % 2 === 0;
const always = () => () => undefined;
const shown = () => true;

/** Whether a blinking piece shows right now: always while `on` is false, or the device asks for reduced motion. */
export function useBlink(on: boolean): boolean {
  const still = useReduceMotion() || !on;

  return useSyncExternalStore(
    still ? always : subscribe,
    still ? shown : shownNow,
  );
}
