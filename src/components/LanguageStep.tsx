"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useLayoutEffect, useState } from "react";

import { HOME_HUB_ATTR } from "@/config/game";
import { strings } from "@/i18n/strings";
import { selectedPack } from "@/lib/entry";
import { enterHub, useChosenPack } from "@/lib/packChoice";
import { getPackShell, listPacks } from "@/packs";

import { Brand } from "./Brand";
import { Template } from "./LangSpan";
import { LegalLinks } from "./LegalLinks";
import { PackFonts } from "./PackFonts";
import { packVars } from "./packVars";
import { Button } from "./ui/Button";
import { PortalRoot } from "./ui/PortalRoot";
import { ToggleGroup } from "./ui/ToggleGroup";

import styles from "./game.module.css";
import n from "./nav.module.css";

const s = strings.nav;

/**
 * The language step (boards LayoutOptsLanguage*): the first screen at `/`
 * until a language is chosen, and the only place to choose another one
 * (`/language`, from the hub's logo, with `< BACK` to the hub; board
 * LangHomeC). One tile per pack; CONTINUE switches to the picked pack,
 * remembers it on this device, and opens the hub. The Privacy, Terms and
 * Credits links sit under CONTINUE: this is what the static `/` renders, so a
 * signed-out visitor and Google's OAuth check find them in its HTML.
 */
export function LanguageStep({ withBack = false }: { withBack?: boolean }) {
  const router = useRouter();
  const pack = useChosenPack();
  // Only the player's own pick is state: until then the tile is the chosen pack, which
  // is the default during hydration and the stored language right after.
  const [picked, setPicked] = useState<string | null>(null);
  const value = selectedPack(picked, pack.meta.id);

  // Reached from the hub, which hid `/`'s language step (HOME_HUB_ATTR): this one must show.
  useLayoutEffect(() => {
    if (withBack) {
      document.documentElement.removeAttribute(HOME_HUB_ATTR);
    }
  }, [withBack]);

  const go = () => {
    enterHub(value);

    if (withBack) {
      router.push("/");
    }
  };

  return (
    <PortalRoot
      className={`${styles.page} ${n.menuScale}`}
      style={packVars(pack)}
    >
      <main className={n.languageStep}>
        {withBack && (
          <Link
            href="/"
            className={`${n.back} ${n.languageBack}`}
            aria-label={s.backAria}
          >
            &lt;<span className={n.backLabel}> {s.back}</span>
          </Link>
        )}
        <Brand place="languageStep" />
        <h1 className={n.languageTitle}>{s.languageHeading}</h1>
        <ToggleGroup
          label={s.languagesLabel}
          options={listPacks().map((p) => p.id)}
          value={value}
          onValueChange={setPicked}
          className={n.tiles}
          optionClassName={() => n.tile}
          renderOption={(id) => <PackTile id={id} />}
        />
        <Button variant="primary" className={n.continue} onClick={go}>
          {s.continue}
        </Button>
        <LegalLinks />
      </main>
    </PortalRoot>
  );
}

/** One pack's tile: its target language in its own words and font, its name, and a sample word. */
function PackTile({ id }: { id: string }) {
  const pack = getPackShell(id);
  const { target, base } = pack.meta;
  const word = pack.meta.sample;

  return (
    <span className={n.tileBody} style={packVars(pack)}>
      <PackFonts pack={pack} />
      <span lang={target.code} dir={target.dir} className={n.tileNative}>
        {target.nativeName}
      </span>
      <span className={n.tileText}>
        <span className={n.tileName}>{target.name.toUpperCase()}</span>
        <span className={n.tileSample}>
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
                  {word.base}
                </span>
              ),
            }}
          />
        </span>
      </span>
    </span>
  );
}
