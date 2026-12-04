"use client";

import { useRouter } from "next/navigation";
import { useMemo } from "react";

import { useAccount } from "@/features/account/useAccount";
import { DAILY_OPTS } from "@/features/daily/daily";
import { duelsSent } from "@/features/duel/history";
import { usePackContent } from "@/features/language/usePackContent";
import { wordStrike } from "@/game/minigames/word-strike/WordStrike";
import { useViewportHeight, viewportVars } from "@/lib/useViewportHeight";

import { PackFonts } from "../../components/PackFonts";
import { packVars } from "../../components/packVars";
import { PortalRoot } from "../../components/ui/PortalRoot";
import { Duel } from "../duel/Duel";
import { useChosenPack } from "../language/ChosenPack";

import styles from "../duel/game.module.css";

/**
 * `/daily`: the daily challenge, a solo Word Strike duel over the day's set.
 * `day` is the server's UTC day, read on arrival: the server sent away a
 * guest or a finished account, and lets a run that finishes here stay on its
 * game over.
 */
export function DailyScreen({ day }: { day: string }) {
  const router = useRouter();
  const shell = useChosenPack();
  const pack = usePackContent(shell.meta.id);
  const account = useAccount();
  const visible = useViewportHeight();
  const run = useMemo(() => ({ day }), [day]);
  // The hub reads the streak on the server: once the run is in, it shows it done.
  const backToHub = async () => {
    await duelsSent();
    router.push("/");
  };

  return (
    <PortalRoot
      className={styles.page}
      style={{ ...packVars(shell), ...viewportVars(visible) }}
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
