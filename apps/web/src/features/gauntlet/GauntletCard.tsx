import type { GauntletMode } from "@fluency-arcade/core/features/gauntlet/gauntlet";
import { useTranslations } from "next-intl";
import type { Ref } from "react";

import { Button } from "../../components/ui/Button";
import { Panel } from "../../components/ui/Panel";
import { GameTiles, ModeHearts } from "./GauntletParts";

import tm from "../../components/title.module.css";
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
  const t = useTranslations();

  return (
    <Panel
      className={`${tm.card} ${tm.gauntletCard}`}
      aria-label={t("gauntlet.name")}
    >
      <div className={`${tm.previewBox} ${g.preview}`}>
        <span
          className={g.previewRow}
          role="img"
          aria-label={t("gauntlet.previewAria")}
        >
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
      <h2 className={tm.cardName}>{t("gauntlet.name").toUpperCase()}</h2>
      <p className={tm.description}>{t("gauntlet.description")}</p>
      <Button
        ref={playRef}
        variant="primary"
        className={tm.play}
        disabled={!ready}
        onClick={onPlay}
      >
        {t("title.play")}
      </Button>
    </Panel>
  );
}
