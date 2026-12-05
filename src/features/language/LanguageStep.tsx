"use client";

import Link from "next/link";
import { useTranslations } from "next-intl";
import {
  type ReactNode,
  type RefObject,
  useEffect,
  useEffectEvent,
  useRef,
  useState,
  useTransition,
} from "react";

import { enterHub } from "@/features/language/server/packChoice";
import { useArrowFocus } from "@/lib/useArrowFocus";
import { getPackShell } from "@/packs";
import { FLAG_GRID, flagPath } from "@/packs/flag";

import { packVars } from "../../components/packVars";
import { Button } from "../../components/ui/Button";
import { PortalRoot } from "../../components/ui/PortalRoot";
import { ToggleGroup } from "../../components/ui/ToggleGroup";
import { useChosenPackId } from "./ChosenPack";

import n from "../../components/nav.module.css";
import styles from "../duel/game.module.css";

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
 * LangPickCBack*). In the **player language**, one flag tile per pack taught
 * from it (`packs`); the chosen pack is picked at first if it is one of them,
 * else the first tile. CONTINUE remembers the picked pack in its cookie and opens the hub. The
 * Privacy, Terms and Credits links sit under CONTINUE: this is what `/`
 * renders for a first visit, so a signed-out visitor and Google's OAuth check
 * find them in its HTML. `brand` and `legalLinks` are the server's `Brand`
 * and `LegalLinks`. In the static shell (`shell`), before the player language
 * is known, the words and tiles hold their place unseen.
 */
export function LanguageStep({
  packs,
  withBack = false,
  shell = false,
  brand,
  legalLinks,
}: {
  packs: string[];
  withBack?: boolean;
  shell?: boolean;
  brand: ReactNode;
  legalLinks: ReactNode;
}) {
  const t = useTranslations();

  // Null in the page's fallback, before the pack is read: no tile is picked yet.
  const chosen = useChosenPackId();
  // Only the player's own pick is state; until then the chosen pack is picked,
  // which follows a pack carried over from old storage after the first render,
  // or the first tile when the chosen pack isn't taught from the player language.
  const [picked, setPicked] = useState<string | null>(null);
  const value =
    picked ??
    (chosen == null ? null : packs.includes(chosen) ? chosen : packs.at(0)) ??
    null;
  const [entering, startEntering] = useTransition();
  const mainRef = useRef<HTMLElement>(null);

  const go = () => {
    if (entering || value == null) {
      return;
    }

    startEntering(async () => {
      await enterHub(value);
    });
  };

  useTileKeys(mainRef, go);

  return (
    <PortalRoot
      className={`${styles.page} ${n.menuScale} ${shell ? n.shellText : ""}`}
      style={value == null ? undefined : packVars(getPackShell(value))}
    >
      <main ref={mainRef} className={n.languageStep}>
        {withBack && (
          <Link
            href="/"
            className={`${n.back} ${n.languageBack}`}
            aria-label={t("nav.backAria")}
          >
            &lt;<span className={n.backLabel}> {t("nav.back")}</span>
          </Link>
        )}
        {brand}
        <h1 className={n.languageTitle}>{t("nav.languageHeading")}</h1>
        <ToggleGroup
          label={t("nav.languagesLabel")}
          options={packs}
          value={value ?? ""}
          onValueChange={setPicked}
          className={`${n.tiles} ${packs.length > TILES_FULL_SIZE ? n.tilesMany : ""}`}
          optionClassName={() => n.tile}
          renderOption={(id) => <PackTile id={id} />}
        />
        <Button
          variant="primary"
          className={n.continue}
          aria-disabled={entering || value == null}
          onClick={go}
        >
          {t("nav.continue")}
        </Button>
        {legalLinks}
      </main>
    </PortalRoot>
  );
}

/**
 * One pack's tile (boards LangPickC*): its flag fills the top at 3:2, crisp on
 * the flag's grid, dimmed unless picked; under it a plate with the target
 * language's own name, in its own words and font, and its name in the
 * player language (the pack's base language).
 */
function PackTile({ id }: { id: string }) {
  const pack = getPackShell(id);
  const { target, base, flag } = pack.meta;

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
        <span lang={target.code} dir={target.dir} className={n.tileNative}>
          {target.nativeName}
        </span>
        <span lang={base.code} dir={base.dir} className={n.tileName}>
          {target.name.toUpperCase()}
        </span>
      </span>
    </>
  );
}
