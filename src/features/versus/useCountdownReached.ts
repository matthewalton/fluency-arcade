import { useEffect, useState } from "react";

/** Whether the room clock has reached `countdownAt` (null: no round dealt yet); once true it stays true. */
export function useCountdownReached(
  countdownAt: number | null,
  now: () => number,
) {
  const [reached, setReached] = useState(false);

  useEffect(() => {
    if (countdownAt == null || reached) {
      return;
    }

    const check = () => {
      if (now() >= countdownAt) {
        setReached(true);
      }
    };

    check();
    const id = window.setInterval(check, 50);

    return () => window.clearInterval(id);
  }, [countdownAt, reached, now]);

  return reached;
}
