"use client";

import { wordbiesBest } from "@fluency-arcade/core/features/wordbies/wordbies";
import { loadPack } from "@fluency-arcade/core/packs/index";
import { useRouter } from "next/navigation";
import { use } from "react";

import { useSoloSettings } from "@/features/single-player/soloSettings";
import { useViewportHeight, viewportVars } from "@/lib/useViewportHeight";

import { packVars } from "../../components/packVars";
import { useScreenAccount } from "../../components/ScreenAccount";
import { PortalRoot } from "../../components/ui/PortalRoot";
import { useChosenPack } from "../language/ChosenPack";
import { Wordbies } from "./Wordbies";

import styles from "../duel/game.module.css";

/**
 * `/wordbies`: a Wordbies run in the chosen pack, at the Single player
 * area's remembered difficulty and Word Strike's direction. It suspends
 * until the pack's words arrive, inside the page's Suspense, whose fallback
 * is the run's skeleton.
 */
export function WordbiesScreen() {
  const router = useRouter();
  const shell = useChosenPack();
  const pack = use(loadPack(shell.meta.id));
  const { difficulty, direction } = useSoloSettings();
  const visible = useViewportHeight();
  const { bests } = useScreenAccount();

  return (
    <PortalRoot
      className={styles.page}
      style={{ ...packVars(shell), ...viewportVars(visible) }}
    >
      <Wordbies
        pack={pack}
        difficulty={difficulty}
        direction={direction}
        // An account with no run yet has a best of 0, as in a duel.
        best={bests && wordbiesBest(bests)}
        onMenu={() => router.push("/single-player")}
      />
    </PortalRoot>
  );
}
