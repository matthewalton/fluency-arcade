import type { Ref } from "react";

import type { GauntletMode } from "@/features/gauntlet/gauntlet";
import { useStrings } from "@/i18n/StringsProvider";

import { Button } from "../../components/ui/Button";
import { Panel } from "../../components/ui/Panel";
import { GameTiles, ModeHearts } from "./GauntletParts";

import t from "../../components/title.module.css";
import g from "./gauntlet.module.css";

/**
 * The active Gauntlet card (round 38, option A2): game tiles around a big
 * "?", the mode's hearts, its name, description and PLAY, edged in the
 * player's teal with a hard glow ring.
 */
export function GauntletCard({
  mode,
  ready,
  playRef,
  onPlay,
}: {
  mode: GauntletMode;
  /** The pack's content has loaded, so a run can be dealt. */
  ready: boolean;
  playRef: Ref<HTMLButtonElement>;
  onPlay: () => void;
}) {
  const strings = useStrings();
  const s = strings.gauntlet;

  return (
    <Panel className={`${t.card} ${t.gauntletCard}`} aria-label={s.name}>
      <div className={`${t.previewBox} ${g.preview}`}>
        <span className={g.previewRow} role="img" aria-label={s.previewAria}>
          <GameTiles
            games={["word-strike", "gap-guard"]}
            className={g.cardTile}
          />
          <span className={g.mystery} aria-hidden="true">
            ?
          </span>
          <GameTiles
            games={["matching-pairs", "listening"]}
            className={g.cardTile}
          />
        </span>
        <ModeHearts mode={mode} className={g.cardHearts} />
      </div>
      <h2 className={t.cardName}>{s.name.toUpperCase()}</h2>
      <p className={t.description}>{s.description}</p>
      <Button
        ref={playRef}
        variant="primary"
        className={t.play}
        disabled={!ready}
        onClick={onPlay}
      >
        {strings.title.play}
      </Button>
    </Panel>
  );
}
