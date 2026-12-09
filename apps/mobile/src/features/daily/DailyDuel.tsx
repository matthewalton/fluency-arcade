import { DAILY_OPTS } from "@fluency-arcade/core/features/daily/daily";
import { wordStrikeRules } from "@fluency-arcade/core/game/minigames/word-strike/wordStrikeRounds";
import type { LanguagePack } from "@fluency-arcade/core/packs/types";
import { useQuery } from "@tanstack/react-query";
import { StyleSheet, View } from "react-native";
import { useTranslations } from "use-intl";

import { Screen } from "@/components/Screen";
import { DuelFrame } from "@/features/duel/DuelFrame";
import { Hud } from "@/features/duel/Hud";
import { HurtFlash } from "@/features/duel/HurtFlash";
import { PromptBoard } from "@/features/duel/PromptBoard";
import { useSaveDuel } from "@/features/duel/useSaveGame";
import { WordStrikeControls } from "@/game/minigames/word-strike/WordStrikeControls";
import { useSoloDuel } from "@/game/useSoloDuel";
import { useReduceMotion } from "@/lib/useReduceMotion";
import { BORDER, colors } from "@/theme/theme";

import { DailyDone } from "./DailyDone";
import { dailyQuery } from "./dailyStatus";

/**
 * The daily challenge, for a signed-in account: a Word Strike duel on Normal,
 * target to base, over the set of the UTC day `day` (the server's, read on
 * arrival), ending on DAILY DONE. Its run goes into word history, where the
 * server counts it for the streak; it keeps no best score.
 */
export function DailyDuel({
  pack,
  day,
  onBack,
  onDone,
}: {
  pack: LanguagePack;
  day: string;
  /** BACK mid-run: the screen the player came from. */
  onBack: () => void;
  /** BACK once the run is over: the hub, leaving the finished daily out of history. */
  onDone: () => void;
}) {
  const t = useTranslations();
  const reduceMotion = useReduceMotion();
  const packId = pack.meta.id;
  const daily = { day };
  const { state, fuseLit, start, submit } = useSoloDuel(
    pack,
    wordStrikeRules,
    DAILY_OPTS,
    null,
    daily,
  );
  const sent = useSaveDuel(
    {
      packId,
      minigameId: wordStrikeRules.id,
      direction: DAILY_OPTS.direction,
      daily,
    },
    state,
  );
  // Read again once the run is in (`saveDuel`), so this is the streak after it.
  const { data, isError } = useQuery(dailyQuery(packId));
  const load =
    sent === undefined
      ? undefined
      : { status: sent && !isError ? (data?.status ?? null) : null };

  const over = state.phase === "gameOver";

  return (
    <Screen>
      <DuelFrame name={t("daily.tag")} onBack={over ? onDone : onBack}>
        <Hud state={state} />
        {over ? (
          <DailyDone state={state} load={load} onBack={onDone} />
        ) : (
          <>
            <PromptBoard
              state={state}
              pack={pack}
              fuseLit={fuseLit}
              onStart={start}
            />
            <View style={styles.strip}>
              <WordStrikeControls
                round={state.round}
                phase={state.phase}
                outcome={state.outcome}
                onSubmit={submit}
              />
            </View>
          </>
        )}
      </DuelFrame>
      {state.hurtKey > 0 && !reduceMotion && <HurtFlash key={state.hurtKey} />}
    </Screen>
  );
}

const styles = StyleSheet.create({
  strip: {
    paddingHorizontal: 16,
    paddingTop: 14,
    paddingBottom: 16,
    backgroundColor: colors.strip,
    borderTopWidth: BORDER,
    borderColor: colors.ink,
  },
});
