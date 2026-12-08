import { builtSentence } from "@fluency-arcade/core/game/minigames/sentence-building/sentenceBuildingRounds";
import { useState } from "react";
import { StyleSheet, View } from "react-native";
import { useTranslations } from "use-intl";

import { LangText } from "@/components/LangText";
import { PixelButton } from "@/components/ui/PixelButton";
import { FeedbackBand } from "@/features/duel/FeedbackBand";
import { FuseBar } from "@/features/duel/FuseBar";
import type { PlayAreaProps } from "@/game/controlsProps";
import { BORDER, colors } from "@/theme/theme";

import { BuiltSentence } from "./BuiltSentence";
import { WordBank } from "./WordBank";

/**
 * Sentence building's board while a round is on: the line to translate, the
 * sentence being built and the fuse, over a strip of the words to place and
 * CHECK. The right or wrong band covers the strip's foot.
 */
export function SentencePlayArea(props: PlayAreaProps) {
  const { rounds, outcome } = props.state;

  // Keyed by the round's number, so each round starts with nothing placed.
  return <SentenceRound key={rounds.length - (outcome ? 1 : 0)} {...props} />;
}

function SentenceRound({
  state,
  pack,
  fuseLit,
  onSubmit,
  locked = false,
  band,
}: PlayAreaProps) {
  const t = useTranslations();
  const { round, phase, outcome } = state;
  const live = phase === "playing" && !locked;
  /** Tile indices in the order the player placed them. */
  const [placed, setPlaced] = useState<number[]>([]);
  const complete = placed.length === (round.options?.length ?? 0);

  return (
    <>
      <View style={styles.play}>
        <LangText
          t={round.prompt}
          numberOfLines={2}
          adjustsFontSizeToFit
          minimumFontScale={0.7}
          style={styles.prompt}
        />
        <BuiltSentence
          round={round}
          placed={placed}
          outcome={outcome}
          live={live}
          onTakeBack={(tile) => setPlaced(placed.filter((p) => p !== tile))}
        />
        <FuseBar lit={fuseLit} />
      </View>
      <View style={styles.strip}>
        <WordBank
          round={round}
          placed={placed}
          live={live}
          onPlace={(tile) => setPlaced([...placed, tile])}
        />
        <PixelButton
          label={t("sentence.check")}
          disabled={!live || !complete}
          onPress={() => onSubmit(builtSentence(round, placed))}
          style={styles.check}
        />
        {band === undefined ? <FeedbackBand state={state} pack={pack} /> : band}
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  play: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
    paddingHorizontal: 16,
    paddingVertical: 8,
  },
  prompt: {
    alignSelf: "stretch",
    fontSize: 20,
    lineHeight: 26,
    color: colors.muted,
    textAlign: "center",
  },
  strip: {
    gap: 12,
    paddingHorizontal: 12,
    paddingTop: 12,
    paddingBottom: 14,
    backgroundColor: colors.strip,
    borderTopWidth: BORDER,
    borderColor: colors.ink,
  },
  // Not full-width: the button is as wide as its word needs.
  check: { alignSelf: "center", minWidth: 160, minHeight: 52 },
});
