import type { LanguagePack } from "@fluency-arcade/core/packs/types";
import { useTranslations } from "next-intl";

import { getVersusMinigame } from "../../game/minigames";
import { VersusBoard } from "../versus/VersusBoard";
import type { ArenaView } from "./arena";
import { arenaBand } from "./arenaBand";
import { ArenaGameOver } from "./ArenaGameOver";
import { ArenaLandedBand } from "./ArenaLanded";
import { ArenaOverBar } from "./ArenaOverBar";
import { ArenaQueue } from "./ArenaQueue";
import type { useArenaAttacks } from "./useArenaAttacks";
import type { useArenaDuel } from "./useArenaDuel";

import a from "./arena.module.css";

/** Your challenge in the Arena frame with the incoming queue beside it (#515), its bands, and game over in its place. */
export function ArenaChallenge({
  view,
  pack,
  duel,
  attacks,
  rivalName,
  rematch,
}: {
  view: ArenaView;
  pack: LanguagePack;
  duel: ReturnType<typeof useArenaDuel>;
  attacks: ReturnType<typeof useArenaAttacks>;
  rivalName: string;
  rematch: () => Promise<void>;
}) {
  const t = useTranslations();
  const { state, current } = duel;

  return (
    <div className={a.play}>
      {state.phase !== "gameOver" && <ArenaQueue slots={attacks.slots} />}
      <VersusBoard
        state={state}
        pack={pack}
        minigame={getVersusMinigame(duel.minigame)}
        fuseLit={duel.fuseLit}
        locked={duel.locked}
        board={duel.board}
        rivalName={rivalName}
        band={arenaBand(state.phase, state.outcome, current, rivalName, t)}
        onSubmit={duel.onSubmit}
        gameOverPanel={<ArenaGameOver view={view} rivalName={rivalName} />}
        overBar={
          <ArenaOverBar view={view} rivalName={rivalName} rematch={rematch} />
        }
      />
      {/* Mounted all along, so a screen reader reads the band when it fills. */}
      <div className={a.landedRegion} role="status">
        {attacks.landed.length > 0 && attacks.landedBand && (
          <ArenaLandedBand attacks={attacks.landed} />
        )}
      </div>
    </div>
  );
}
