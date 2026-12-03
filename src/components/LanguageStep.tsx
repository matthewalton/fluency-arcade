"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  type RefObject,
  useEffect,
  useEffectEvent,
  useLayoutEffect,
  useRef,
  useState,
} from "react";

import { HOME_HUB_ATTR } from "@/config/game";
import { strings } from "@/i18n/strings";
import { selectedPack } from "@/lib/entry";
import { enterHub, useChosenPack } from "@/lib/packChoice";
import { useArrowFocus } from "@/lib/useArrowFocus";
import { getPackShell, listPacks } from "@/packs";
import { FLAG_GRID, flagPath } from "@/packs/flag";

import { Brand } from "./Brand";
import { LegalLinks } from "./LegalLinks";
import { PackFonts } from "./PackFonts";
import { packVars } from "./packVars";
import { Button } from "./ui/Button";
import { PortalRoot } from "./ui/PortalRoot";
import { ToggleGroup } from "./ui/ToggleGroup";

import styles from "./game.module.css";
import n from "./nav.module.css";

const s = strings.nav;

/** Up to this many packs the tiles show at full size; more get smaller tiles (boards LangPickC8*). */
const TILES_FULL_SIZE = 4;

/**
 * The flag tiles' keys inside `mainRef`: the arrow keys move around the grid
 * in every direction (Radix's own ← → run along it in reading order; ↑ ↓ go by
 * position), and Enter on a tile is CONTINUE.
 */
function useTileKeys(mainRef: RefObject<HTMLElement | null>, go: () => void) {
  const tile = `.${n.tile}`;
  const onKey = useEffectEvent((e: KeyboardEvent) => {
    if (
      e.key === "Enter" &&
      !e.repeat &&
      e.target instanceof Element &&
      e.target.closest(tile)
    ) {
      e.preventDefault();
      go();
    }
  });

  useArrowFocus(mainRef, tile);

  useEffect(() => {
    const listen = (e: KeyboardEvent) => onKey(e);

    document.addEventListener("keydown", listen);

    return () => document.removeEventListener("keydown", listen);
  }, []);
}

/**
 * The language step (boards LangPickC*, round 35): the first screen at `/`
 * until a language is chosen, and the only place to choose another one
 * (`/language`, from the hub's logo, with `< BACK` to the hub; board
 * LangPickCBack*). One flag tile per pack; CONTINUE switches to the picked pack,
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
  const packs = listPacks().map((p) => p.id);
  const mainRef = useRef<HTMLElement>(null);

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

  useTileKeys(mainRef, go);

  return (
    <PortalRoot
      className={`${styles.page} ${n.menuScale}`}
      style={packVars(pack)}
    >
      <main ref={mainRef} className={n.languageStep}>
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
          options={packs}
          value={value}
          onValueChange={setPicked}
          className={`${n.tiles} ${packs.length > TILES_FULL_SIZE ? n.tilesMany : ""}`}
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

/**
 * One pack's tile (boards LangPickC*): its flag fills the top at 3:2, crisp on
 * the flag's grid, dimmed unless picked; under it a plate with the target
 * language's own name, in its own words and font, and its name in English.
 */
function PackTile({ id }: { id: string }) {
  const pack = getPackShell(id);
  const { target, flag } = pack.meta;

  return (
    <>
      <span className={n.tileFlag}>
        <svg
          viewBox={`0 0 ${FLAG_GRID.width} ${FLAG_GRID.height}`}
          preserveAspectRatio="none"
          shapeRendering="crispEdges"
          aria-hidden="true"
        >
          {flag.map(({ fill, rects }, i) => (
            // Index key: the list is fixed while shown, drawn in order (a later colour paints over an earlier one).
            <path key={i} fill={fill} d={flagPath(rects)} />
          ))}
        </svg>
      </span>
      <span className={n.tilePlate} style={packVars(pack)}>
        <PackFonts pack={pack} />
        <span lang={target.code} dir={target.dir} className={n.tileNative}>
          {target.nativeName}
        </span>
        <span className={n.tileName}>{target.name.toUpperCase()}</span>
      </span>
    </>
  );
}
