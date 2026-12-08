import type { VersusBandView } from "@fluency-arcade/core/features/versus/versusBand";
import type { DuelState } from "@fluency-arcade/core/game/duel";
import type { RoundVersusMinigameId } from "@fluency-arcade/core/game/minigames/shared/ids";
import type { LanguagePack } from "@fluency-arcade/core/packs/types";
import { StyleSheet, View } from "react-native";

import { VIEWS } from "@/features/duel/DuelBoard";
import { FuseBar } from "@/features/duel/FuseBar";
import { PromptBoard } from "@/features/duel/PromptBoard";
import { VersusPairsGrid } from "@/game/minigames/matching-pairs/VersusPairsGrid";
import { BORDER, colors } from "@/theme/theme";

import { VersusBand } from "./VersusBand";

/** Versus starts a Listening round's fuse by the server's clock, not by this phone's speech. */
const byServerClock = () => undefined;
const noStart = () => undefined;

/**
 * A versus duel's board under the HUD, as the web's: the prompt with the
 * versus band over it and the controls strip under it, or, while a round is
 * on, the minigame's own play area with the band in its outcome's place, or
 * the shared Matching pairs board's tiles under its fuse. The countdown
 * always takes the prompt board.
 */
export function VersusBoard({
  state,
  pack,
  minigame,
  fuseLit,
  locked,
  board,
  rivalName,
  band,
  onSubmit,
}: {
  state: DuelState;
  pack: LanguagePack;
  minigame: RoundVersusMinigameId;
  fuseLit: number;
  locked: boolean;
  /** A shared Matching pairs board: each player's claimed tiles, and the lockout's pips still lit. */
  board: { mine: readonly string[]; theirs: readonly string[]; pips: number };
  rivalName: string;
  band: VersusBandView | null;
  /** Settles once the server has replied to the answer, or the send failed. */
  onSubmit: (answer: string) => Promise<void>;
}) {
  const { phase, round } = state;
  const send = (answer: string) => void onSubmit(answer);
  const bandView = band && <VersusBand state={state} pack={pack} band={band} />;
  const inRound = phase === "playing" || phase === "resolving";

  // Matching pairs' tiles sit under its fuse; a new board starts with fresh picks.
  if (round.tiles && inRound) {
    return (
      <View style={styles.pairs}>
        <FuseBar lit={fuseLit} />
        <VersusPairsGrid
          key={round.promptId}
          state={state}
          board={board}
          rivalName={rivalName}
          onSubmit={onSubmit}
        />
        {bandView}
      </View>
    );
  }

  const { Controls, PlayArea } = VIEWS[minigame];

  if (PlayArea && inRound) {
    return (
      <PlayArea
        state={state}
        pack={pack}
        fuseLit={fuseLit}
        onSubmit={send}
        onSpoken={byServerClock}
        locked={locked}
        band={bandView}
      />
    );
  }

  return (
    <>
      <PromptBoard
        state={state}
        pack={pack}
        fuseLit={fuseLit}
        onStart={noStart}
        band={bandView}
      />
      {Controls && (
        <View style={styles.strip}>
          <Controls
            round={round}
            phase={phase}
            outcome={state.outcome}
            onSubmit={send}
            locked={locked}
          />
        </View>
      )}
    </>
  );
}

const styles = StyleSheet.create({
  pairs: {
    flex: 1,
    gap: 10,
    paddingHorizontal: 12,
    // Room for the band over the board's foot.
    paddingBottom: 64,
    overflow: "hidden",
  },
  strip: {
    paddingHorizontal: 16,
    paddingTop: 14,
    paddingBottom: 16,
    backgroundColor: colors.strip,
    borderTopWidth: BORDER,
    borderColor: colors.ink,
  },
});
