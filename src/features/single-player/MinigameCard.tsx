import type { Ref } from "react";

import type { AnyMinigame, MinigameOptions } from "@/game/types";
import { fill } from "@/i18n/fill";
import { useStrings } from "@/i18n/StringsProvider";
import type { LanguagePack, PackShell } from "@/packs/types";

import { Button } from "../../components/ui/Button";
import { Panel } from "../../components/ui/Panel";

import t from "../../components/title.module.css";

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
  const strings = useStrings();

  const name = strings.modes[minigame.id] ?? minigame.id;
  const info = strings.minigameInfo[minigame.id];
  const Preview = minigame.Preview;

  return (
    <Panel className={t.card} aria-label={name}>
      <div className={t.previewBox}>
        {content && <Preview pack={content} opts={opts} />}
      </div>
      <h2 className={t.cardName}>{name.toUpperCase()}</h2>
      <p className={t.description}>
        {fill(info.description, { language: pack.meta.target.name })}
      </p>
      <Button
        ref={playRef}
        variant="primary"
        className={t.play}
        disabled={!content}
        onClick={() => onPlay(minigame.id)}
      >
        {strings.title.play}
      </Button>
    </Panel>
  );
}
