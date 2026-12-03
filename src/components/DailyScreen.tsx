"use client";

import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";

import { DAILY_OPTS, dailyWords } from "@/game/daily";
import { wordStrike } from "@/game/minigames/WordStrike";
import { loadDailyStatus } from "@/lib/history";
import { useChosenPack } from "@/lib/packChoice";
import { useAccount } from "@/lib/useAccount";
import { usePackContent } from "@/lib/usePackContent";
import { useViewportHeight, viewportHeightVar } from "@/lib/useViewportHeight";

import { PackFonts } from "./PackFonts";
import { packVars } from "./packVars";
import { Duel } from "./SoloScreen";
import { PortalRoot } from "./ui/PortalRoot";

import styles from "./game.module.css";

/**
 * `/daily`: the daily challenge, a solo Word Strike duel over the day's set.
 * Only an account that hasn't completed today's challenge stays; a guest or
 * a finished account goes back to the hub.
 */
export function DailyScreen() {
  const router = useRouter();
  const shell = useChosenPack();
  const pack = usePackContent(shell.meta.id);
  const account = useAccount(shell.meta.id);
  const viewportHeight = useViewportHeight();
  const userId = account.user?.id ?? null;

  // The day to play is the server's, read once on arrival: finishing the
  // challenge here must not send the player away from its game over.
  const [arrival, setArrival] = useState<{ key: string; day: string } | null>(
    null,
  );
  const key = `${userId}:${shell.meta.id}`;

  useEffect(() => {
    if (account.pending) {
      return;
    }

    if (!userId) {
      router.replace("/");

      return;
    }

    let live = true;
    const load = async () => {
      try {
        const status = await loadDailyStatus(shell.meta.id);

        if (!live) {
          return;
        }

        if (!status || status.doneToday) {
          router.replace("/");
        } else {
          setArrival({ key, day: status.day });
        }
      } catch {
        // Offline: back to the hub, where the card says nothing.
        if (live) {
          router.replace("/");
        }
      }
    };

    void load();

    return () => {
      live = false;
    };
  }, [account.pending, userId, shell.meta.id, key, router]);

  const day = arrival?.key === key ? arrival.day : null;
  const run = useMemo(() => (day ? { day } : null), [day]);
  const empty =
    pack != null && run != null && dailyWords(pack, run.day).length === 0;
  const ready = pack != null && run != null && !empty;

  // A pack with nothing to ask has no daily challenge: back to the hub.
  useEffect(() => {
    if (empty) {
      router.replace("/");
    }
  }, [empty, router]);

  return (
    <PortalRoot
      className={styles.page}
      style={{ ...packVars(shell), ...viewportHeightVar(viewportHeight) }}
    >
      <PackFonts pack={shell} />
      {ready && (
        <Duel
          pack={pack}
          minigame={wordStrike}
          direction={DAILY_OPTS.direction}
          difficulty={DAILY_OPTS.difficulty}
          practice={false}
          daily={run}
          onMenu={() => router.push("/")}
          account={account}
        />
      )}
    </PortalRoot>
  );
}
