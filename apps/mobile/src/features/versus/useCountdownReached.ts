import { useEffect, useEffectEvent, useState } from "react";

/** Whether the room clock has reached `countdownAt` (null: no round dealt yet); once true it stays true. As the web's. */
export function useCountdownReached(
  countdownAt: number | null,
  now: () => number,
) {
  const [reached, setReached] = useState(false);
  const nowFromEffect = useEffectEvent(now);

  useEffect(() => {
    if (countdownAt == null || reached) {
      return;
    }

    const check = () => {
      if (nowFromEffect() >= countdownAt) {
        setReached(true);
      }
    };

    check();
    const id = setInterval(check, 50);

    return () => clearInterval(id);
  }, [countdownAt, reached]);

  return reached;
}
