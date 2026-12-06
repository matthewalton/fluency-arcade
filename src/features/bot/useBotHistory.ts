import { useQueryClient } from "@tanstack/react-query";
import { useEffect, useEffectEvent, useRef, useState } from "react";

import { newDuelId, sendRecord } from "@/features/duel/history";
import { WORD_STATS_KEY } from "@/features/wordbook/wordStats";
import type { DuelRecord } from "@/server/history";

/**
 * A bot match in word history (#452, ADR 0008): sent once, the solo way, at
 * game over or when the player leaves it, as `record` makes it then. Each
 * match mounts afresh, so PLAY AGAIN is a new recorded game. A guest sends
 * nothing.
 */
export function useBotHistory(
  over: boolean,
  record: (id: string, endedAt: number) => DuelRecord,
) {
  const [id] = useState(newDuelId);
  const sent = useRef(false);
  const queryClient = useQueryClient();

  const send = () => {
    const made = record(id, performance.now());

    // A match left before its first round has nothing to keep yet.
    if (sent.current || made.rounds.length === 0) {
      return;
    }

    sent.current = true;

    // sendRecord never rejects.
    const settle = async () => {
      await sendRecord(made);
      // The Wordbook's open rows ask the round log again for this match's answers.
      await queryClient.invalidateQueries({ queryKey: [WORD_STATS_KEY] });
    };

    void settle();
  };
  const sendFromEffect = useEffectEvent(send);

  useEffect(() => {
    if (over) {
      sendFromEffect();
    }
  }, [over]);

  // Leaving mid-match (MENU) unmounts it; a closed tab loses it.
  useEffect(() => () => sendFromEffect(), []);
}
