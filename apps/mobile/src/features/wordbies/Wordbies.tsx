import { WORDBIES_ID } from "@fluency-arcade/core/config/game";
import {
  answerLang,
  type Difficulty,
  type Direction,
} from "@fluency-arcade/core/game/types";
import type { LanguagePack } from "@fluency-arcade/core/packs/types";
import { useQuery } from "@tanstack/react-query";
import { useTranslations } from "use-intl";

import { Screen } from "@/components/Screen";
import { useSignedIn } from "@/features/account/authClient";
import { bestQuery, saveWordbies } from "@/features/duel/accountSaves";
import { DuelFrame } from "@/features/duel/DuelFrame";
import { HurtFlash } from "@/features/duel/HurtFlash";
import { useSaveGame } from "@/features/duel/useSaveGame";
import { useReduceMotion } from "@/lib/useReduceMotion";

import { useWordbies } from "./useWordbies";
import { WordbiesGameOver } from "./WordbiesGameOver";
import { WordbiesHud } from "./WordbiesHud";
import { WordbiesInput } from "./WordbiesInput";
import { WordbiesOverlay } from "./WordbiesOverlay";
import { WordbiesScene } from "./WordbiesScene";

/**
 * A Wordbies run in the duel frame (round 53, `Wd53AApp`): BACK and sound
 * in the bar, then WORDBIES on the plate, the HUD and wave bar, the
 * graveyard and the answer input on the board, or game over in their place.
 * A signed-in account's run keeps its best score and word history; a
 * guest's keeps nothing.
 */
export function Wordbies({
  pack,
  difficulty,
  direction,
  onBack,
}: {
  pack: LanguagePack;
  difficulty: Difficulty;
  direction: Direction;
  onBack: () => void;
}) {
  const t = useTranslations();
  const reduceMotion = useReduceMotion();
  const packId = pack.meta.id;
  const signedIn = useSignedIn();
  const { data: best = null } = useQuery(
    bestQuery(packId, WORDBIES_ID, signedIn),
  );
  const { state, start, answer } = useWordbies(
    pack,
    difficulty,
    direction,
    best,
  );
  const { phase, hurtKey } = state;
  const lang = answerLang(
    direction === "toTarget" ? pack.meta.target : pack.meta.base,
  );

  useSaveGame(
    signedIn,
    {
      startedAt: state.startedAt,
      played: state.rounds.length > 0,
      over: phase === "gameOver",
    },
    (queryClient, endedAt) =>
      saveWordbies(queryClient, packId, direction, state, endedAt),
  );

  return (
    <Screen>
      <DuelFrame
        name={t("wordbies.name")}
        onBack={onBack}
        backLabel={t("wordbies.backAria")}
      >
        <WordbiesHud state={state} />
        {phase === "gameOver" ? (
          <WordbiesGameOver state={state} pack={pack} onStart={start} />
        ) : (
          <>
            <WordbiesScene
              state={state}
              overlay={<WordbiesOverlay state={state} onStart={start} />}
            />
            <WordbiesInput
              phase={phase}
              answerLang={lang}
              wrongKey={state.wrongKey}
              answered={state.score + state.wrongKey}
              onAnswer={answer}
            />
          </>
        )}
      </DuelFrame>
      {hurtKey > 0 && !reduceMotion && <HurtFlash key={hurtKey} />}
    </Screen>
  );
}
