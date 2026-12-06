import { useQueryClient } from "@tanstack/react-query";
import { useEffect, useEffectEvent, useRef } from "react";

import { gameOverReadsQuery } from "./gameOverReads";

/**
 * Reads what game over's tip needs before the board appears, so Stik's strip
 * has the tip's size from the start: once for each new list of missed items
 * (`missed`, null while there is nothing to read yet). One read at a time:
 * a list that changes during a read is read once that one lands, so a run
 * missing word after word on a slow network doesn't queue a read per miss.
 * The game is sent to word history after these reads (server actions run in
 * order), so their totals never include it. Returns a wait for the reads
 * under way, for a game over that has no band to cover them.
 */
export function usePrefetchGameOverReads(
  packId: string,
  missed: readonly string[] | null,
  game: number,
) {
  const queryClient = useQueryClient();
  // The ids as one string, so a new array with the same ids reads nothing.
  const key = missed && missed.length > 0 ? missed.join("\u0000") : null;
  // The latest list to read, with its game: a read that lands reads it if it changed.
  const wanted = useRef<{ key: string; game: number } | null>(null);
  // The reads under way, until the latest list is read.
  const pending = useRef<Promise<void> | null>(null);
  const readAll = async () => {
    try {
      for (
        let next = wanted.current;
        next !== null;
        next = wanted.current === next ? null : wanted.current
      ) {
        await queryClient.query(
          gameOverReadsQuery(packId, next.key.split("\u0000"), next.game),
        );
      }
    } catch {
      // Never thrown (the read falls back itself); game over reads it again if so.
    } finally {
      pending.current = null;
    }
  };
  const prefetch = useEffectEvent(() => {
    if (!pending.current) {
      pending.current = readAll();
    }
  });

  useEffect(() => {
    if (key !== null) {
      wanted.current = { key, game };
      prefetch();
    }
  }, [key, game]);

  /** Resolves once the reads under way have landed, or after `maxMs`, whichever is first. */
  return async (maxMs: number): Promise<void> => {
    const reads = pending.current;

    if (!reads) {
      return;
    }

    let timer = 0;

    try {
      await Promise.race([
        reads,
        new Promise<void>((resolve) => {
          timer = window.setTimeout(resolve, maxMs);
        }),
      ]);
    } finally {
      window.clearTimeout(timer);
    }
  };
}
