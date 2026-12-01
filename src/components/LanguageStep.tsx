"use client";

import { useState } from "react";
import { strings } from "@/i18n/strings";
import { enterHub, setRememberPack, useChosenPack } from "@/lib/packChoice";
import { askableWords, getPackShell, listPacks } from "@/packs";
import { usePackContent } from "@/lib/usePackContent";
import { Brand } from "./Brand";
import styles from "./game.module.css";
import { Template } from "./LangSpan";
import n from "./nav.module.css";
import { PackFonts, packVars } from "./PackFonts";
import { Button } from "./ui/Button";
import { PortalRoot } from "./ui/PortalRoot";
import { ToggleGroup } from "./ui/ToggleGroup";

const s = strings.nav;

/**
 * The language step (boards LayoutOptsLanguage*): the first screen at `/`
 * until a language is remembered. One tile per pack; CONTINUE switches to
 * the picked pack, remembers it on this device, and opens the hub.
 */
export function LanguageStep() {
  const pack = useChosenPack();
  const [picked, setPicked] = useState(pack.meta.id);

  const go = () => {
    setRememberPack(true);
    enterHub(picked);
  };

  return (
    <PortalRoot className={`${styles.page} ${n.menuScale}`} style={packVars(pack)}>
      <main className={n.languageStep}>
        <Brand centred />
        <h1 className={n.languageTitle}>{s.languageHeading}</h1>
        <ToggleGroup
          label={s.languagesLabel}
          options={listPacks().map((p) => p.id)}
          value={picked}
          onValueChange={setPicked}
          className={n.tiles}
          optionClassName={() => n.tile}
          renderOption={(id) => <PackTile id={id} />}
        />
        <Button variant="primary" className={n.continue} onClick={go}>
          {s.continue}
        </Button>
      </main>
    </PortalRoot>
  );
}

/** One pack's tile: its target language in its own words and font, its name, and a sample word. */
function PackTile({ id }: { id: string }) {
  const pack = getPackShell(id);
  const { target, base } = pack.meta;
  // The sample word comes with the pack's words, a moment after the tile; its line keeps its height meanwhile.
  const content = usePackContent(id);
  const word = content ? askableWords(content)[0] : undefined;
  const loading = content == null;
  return (
    <span className={n.tileBody} style={packVars(pack)}>
      <PackFonts pack={pack} />
      <span lang={target.code} dir={target.dir} className={n.tileNative}>
        {target.nativeName}
      </span>
      <span className={n.tileText}>
        <span className={n.tileName}>{target.name.toUpperCase()}</span>
        {(word || loading) && (
          <span className={n.tileSample}>
            {word ? (
              <Template
                text={s.sample}
                values={{
                  target: (
                    <span lang={target.code} dir={target.dir}>
                      {word.target}
                    </span>
                  ),
                  base: (
                    <span lang={base.code} dir={base.dir}>
                      {word.base[0]}
                    </span>
                  ),
                }}
              />
            ) : (
              "\u00a0"
            )}
          </span>
        )}
      </span>
    </span>
  );
}
