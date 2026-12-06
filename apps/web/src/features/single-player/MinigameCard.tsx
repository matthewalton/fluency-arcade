import type { MinigameOptions } from "@fluency-arcade/core/game/types";
import type { LanguagePack, PackShell } from "@fluency-arcade/core/packs/types";
import { useTranslations } from "next-intl";
import type { Ref } from "react";

import type { AnyMinigame } from "@/game/types";

import { Button } from "../../components/ui/Button";
import { Panel } from "../../components/ui/Panel";

import tm from "../../components/title.module.css";

/** The active minigame card: its preview, name, description and PLAY. */
export function MinigameCard({
  pack,
  content,
  minigame,
  opts,
  playRef,
  onPlay,
}: {
  pack: PackShell;
  /** The pack with its words and gaps; the preview waits for it (its box keeps its size). */
  content: LanguagePack | null;
  minigame: AnyMinigame;
  opts: MinigameOptions;
  playRef: Ref<HTMLButtonElement>;
  onPlay: (id: string) => void;
}) {
  const t = useTranslations();

  const name = t(`modes.${minigame.id}`);
  const Preview = minigame.Preview;

  return (
    <Panel className={tm.card} aria-label={name}>
      <div className={tm.previewBox}>
        {content && <Preview pack={content} opts={opts} />}
      </div>
      <h2 className={tm.cardName}>{name.toUpperCase()}</h2>
      <p className={tm.description}>
        {t(`minigameInfo.${minigame.id}.description`, {
          language: pack.meta.target.name,
        })}
      </p>
      <Button
        ref={playRef}
        variant="primary"
        className={tm.play}
        disabled={!content}
        onClick={() => onPlay(minigame.id)}
      >
        {t("title.play")}
      </Button>
    </Panel>
  );
}
