import type { GauntletMode } from "@fluency-arcade/core/features/gauntlet/gauntlet";
import type { LanguagePack } from "@fluency-arcade/core/packs/types";
import { useQuery } from "@tanstack/react-query";
import { useTranslations } from "use-intl";

import { Screen } from "@/components/Screen";
import { useSignedIn } from "@/features/account/authClient";
import { DuelBoard } from "@/features/duel/DuelBoard";
import { DuelFrame } from "@/features/duel/DuelFrame";
import { GameOverPanel } from "@/features/duel/GameOverPanel";
import { HurtFlash } from "@/features/duel/HurtFlash";
import type { MobileRoundMinigameId } from "@/game/minigames/mobileMinigames";
import { useReduceMotion } from "@/lib/useReduceMotion";

import { GauntletHud } from "./GauntletHud";
import { gauntletBestsQuery } from "./gauntletReads";
import { RoundStart } from "./RoundStart";
import { useGauntlet } from "./useGauntlet";

/**
 * One Gauntlet run, as on the web: the ready screen, a random minigame each
 * round behind its start band, played as on its own solo screen, and game
 * over with the rounds survived and LEADERBOARD. A signed-in account's run
 * is saved at game over, against its best run in the mode; a guest's isn't.
 */
export function Gauntlet({
  pack,
  games,
  mode,
  onBack,
  onOpenSignIn,
  onOpenLeaderboard,
}: {
  pack: LanguagePack;
  /** The minigames a run deals: those the pack (and, for Listening, the device's voices) can play, Typing race aside. */
  games: readonly MobileRoundMinigameId[];
  mode: GauntletMode;
  onBack: () => void;
  onOpenSignIn: () => void;
  onOpenLeaderboard: () => void;
}) {
  const t = useTranslations();
  const reduceMotion = useReduceMotion();
  const signedIn = useSignedIn();
  const { data: bests } = useQuery(gauntletBestsQuery(pack.meta.id, signedIn));
  const { state, minigameId, fuseLit, start, submit, spoken } = useGauntlet(
    pack,
    games,
    mode,
    bests?.[mode] ?? null,
    signedIn,
  );
  const run = state.gauntlet;

  return (
    <Screen>
      <DuelFrame name={t("gauntlet.name")} onBack={onBack}>
        <GauntletHud state={state} />
        {state.phase === "gameOver" ? (
          <GameOverPanel
            state={state}
            pack={pack}
            signedIn={signedIn}
            onStart={start}
            onOpenSignIn={onOpenSignIn}
            link={{ label: t("nav.leaderboard"), onPress: onOpenLeaderboard }}
            kept={false}
            result={{
              score:
                state.score === 1
                  ? t("gauntlet.survivedOne")
                  : t("gauntlet.survived", { n: state.score }),
              tag: t(`gauntlet.modes.${mode}`),
            }}
          />
        ) : run?.intro && state.phase === "playing" ? (
          <RoundStart run={run} />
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
