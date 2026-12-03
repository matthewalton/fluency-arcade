"use client";

import { useRouter } from "next/navigation";
import { useMemo } from "react";

import { DAILY_OPTS } from "@/game/daily";
import { wordStrike } from "@/game/minigames/WordStrike";
import { duelsSent } from "@/lib/history";
import { useAccount } from "@/lib/useAccount";
import { usePackContent } from "@/lib/usePackContent";
import { useViewportHeight, viewportHeightVar } from "@/lib/useViewportHeight";

import { useChosenPack } from "./ChosenPack";
import { PackFonts } from "./PackFonts";
import { packVars } from "./packVars";
import { Duel } from "./SoloScreen";
import { PortalRoot } from "./ui/PortalRoot";

import styles from "./game.module.css";

/**
 * `/daily`: the daily challenge, a solo Word Strike duel over the day's set.
 * `day` is the server's UTC day, read on arrival: the server sent away a
 * guest or a finished account, and finishing the challenge here doesn't
 * send the player away from its game over.
 */
export function DailyScreen({ day }: { day: string }) {
  const router = useRouter();
  const shell = useChosenPack();
  const pack = usePackContent(shell.meta.id);
  const account = useAccount();
  const viewportHeight = useViewportHeight();
  const run = useMemo(() => ({ day }), [day]);
  // The hub reads the streak on the server: once the run is in, it shows it done.
  const backToHub = async () => {
    await duelsSent();
    router.push("/");
  };

  return (
    <PortalRoot
      className={styles.page}
      style={{ ...packVars(shell), ...viewportHeightVar(viewportHeight) }}
    >
      <PackFonts pack={shell} />
      {pack && (
        <Duel
          pack={pack}
          minigame={wordStrike}
          direction={DAILY_OPTS.direction}
          difficulty={DAILY_OPTS.difficulty}
          practice={false}
          daily={run}
          onMenu={() => void backToHub()}
          account={account}
        />
      )}
    </PortalRoot>
  );
}
