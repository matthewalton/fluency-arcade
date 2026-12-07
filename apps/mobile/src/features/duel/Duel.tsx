import { duelDirection } from "@fluency-arcade/core/game/minigames/shared/ids";
import type { Difficulty, Direction } from "@fluency-arcade/core/game/types";
import type { LanguagePack } from "@fluency-arcade/core/packs/types";
import { useQuery } from "@tanstack/react-query";
import { useTranslations } from "use-intl";

import { Screen } from "@/components/Screen";
import { useSignedIn } from "@/features/account/authClient";
import {
  MINIGAME_RULES,
  type MobileRoundMinigameId,
} from "@/game/minigames/mobileMinigames";
import { useSoloDuel } from "@/game/useSoloDuel";
import { useReduceMotion } from "@/lib/useReduceMotion";

import { bestQuery } from "./accountSaves";
import { DuelBoard } from "./DuelBoard";
import { DuelFrame } from "./DuelFrame";
import { GameOverPanel } from "./GameOverPanel";
import { Hud } from "./Hud";
import { HurtFlash } from "./HurtFlash";
import { useSaveDuel } from "./useSaveGame";

/**
 * One duel: the ready screen, the rounds and game over, in the duel frame. A
 * signed-in account's duel counts in its word history and best scores; a
 * guest's keeps nothing.
 */
export function Duel({
  pack,
  minigameId,
  difficulty,
  direction,
  onBack,
  onOpenSignIn,
}: {
  pack: LanguagePack;
  minigameId: MobileRoundMinigameId;
  difficulty: Difficulty;
  /** Word Strike's; the other minigames ask their own way round. */
  direction: Direction;
  onBack: () => void;
  onOpenSignIn: () => void;
}) {
  const t = useTranslations();
  const reduceMotion = useReduceMotion();
  const packId = pack.meta.id;
  const signedIn = useSignedIn();
  const { data: best = null } = useQuery(
    bestQuery(packId, minigameId, signedIn),
  );
  const { state, fuseLit, start, submit, spoken } = useSoloDuel(
    pack,
    MINIGAME_RULES[minigameId],
    { direction, difficulty },
    best,
  );

  useSaveDuel(
    signedIn,
    { packId, minigameId, direction: duelDirection(minigameId, direction) },
    state,
  );

  return (
    <Screen>
      <DuelFrame name={t(`modes.${minigameId}`)} onBack={onBack}>
        <Hud state={state} />
        {state.phase === "gameOver" ? (
          <GameOverPanel
            state={state}
            pack={pack}
            signedIn={signedIn}
            onStart={start}
            onOpenSignIn={onOpenSignIn}
          />
        ) : (
          <DuelBoard
            state={state}
            pack={pack}
            minigameId={minigameId}
            fuseLit={fuseLit}
            onStart={start}
            onSubmit={submit}
            onSpoken={spoken}
          />
        )}
      </DuelFrame>
      {state.hurtKey > 0 && !reduceMotion && <HurtFlash key={state.hurtKey} />}
    </Screen>
  );
}
