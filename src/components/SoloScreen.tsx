"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useLayoutEffect, useMemo, useState, type ReactNode } from "react";
import { getMinigame, MINIGAMES, minigamesFor } from "@/game/minigames";
import { practiceWayOf } from "@/game/minigames/ids";
import type { Difficulty, Direction, Minigame, MinigameOptions } from "@/game/types";
import { isDailyDone } from "@/game/duel";
import { useDuel, type DailyRun } from "@/game/useDuel";
import { strings } from "@/i18n/strings";
import { useAccount, type Account } from "@/lib/useAccount";
import { useChosenPack } from "@/lib/packChoice";
import { takePractice } from "@/lib/practiceLink";
import { useSoloSettings, type SoloSettings } from "@/lib/soloSettings";
import { useDuelSounds } from "@/lib/useDuelSounds";
import { useViewportHeight, viewportHeightVar } from "@/lib/useViewportHeight";
import { usePackContent } from "@/lib/usePackContent";
import type { LanguagePack, PackShell } from "@/packs/types";
import a from "./account.module.css";
import { BookIcon } from "./BookIcon";
import styles from "./game.module.css";
import n from "./nav.module.css";
import { DailyResult } from "./DailyResult";
import { Hud } from "./Hud";
import { PackFonts, packVars } from "./PackFonts";
import { PromptBoard } from "./PromptBoard";
import { SignInDialog } from "./SignInDialog";
import { SoundButton } from "./SoundButton";
import { Button } from "./ui/Button";
import { PortalRoot } from "./ui/PortalRoot";

/** What the Single player area gets from the solo screen around it. */
export interface SoloMenuProps {
  pack: PackShell;
  /** The pack with its words and gaps; null until they have loaded. */
  content: LanguagePack | null;
  /** The minigames the pack has content for; all of them until it has loaded. */
  minigames: Minigame[];
  account: Account;
  settings: SoloSettings;
  /** The minigame played last this visit, so its card is the active one. */
  lastId: string;
  play: (id: string) => void;
  openSignIn: () => void;
}

/**
 * A practice duel (from the Wordbook) asks only the account's missed items
 * (the filtered ones, when the Wordbook was filtered) and keeps no best; it is
 * asked in the way the Wordbook picked, without changing the saved direction.
 */
type View = { name: "menu" } | { name: "duel"; run: number; practice?: { direction: Direction; itemIds: readonly string[] | null } };

/**
 * The screen that starts solo duels: loads the chosen pack and the session,
 * shows its menu (the Single player area), and swaps it for the duel until
 * MENU brings the menu back. The Wordbook's practice links land here too.
 */
export function SoloScreen({ menu }: { menu: (props: SoloMenuProps) => ReactNode }) {
  const shell = useChosenPack();
  const pack = usePackContent(shell.meta.id);
  // Until the pack's content has loaded, every minigame is taken to have content.
  const minigames = pack ? minigamesFor(pack) : MINIGAMES;
  const [view, setView] = useState<View>({ name: "menu" });
  const [minigameId, setMinigameId] = useState<string>(MINIGAMES[0].id);
  const settings = useSoloSettings();
  const account = useAccount(shell.meta.id);
  const [signInOpen, setSignInOpen] = useState(false);
  const openSignIn = () => setSignInOpen(true);
  // The duel fits the visible height, so a phone keyboard doesn't push it off screen.
  const viewportHeight = useViewportHeight();

  // The page is kept (hidden) between visits. Coming back by a link (not
  // back or forward) never shows a practice duel from an earlier visit.
  const { bfcacheId } = useRouter();
  const [visit, setVisit] = useState(bfcacheId);
  if (visit !== bfcacheId) {
    setVisit(bfcacheId);
    if (view.name === "duel" && view.practice) setView({ name: "menu" });
  }

  // Arriving from a Wordbook practice link: that way's duel, set to practise,
  // before the first paint. A layout effect rather than state set up on mount,
  // because it must run each time the kept page is shown; the state it sets
  // renders before the browser paints, so the menu never shows. Only accounts
  // see practice links.
  const { direction } = settings;
  useLayoutEffect(() => {
    // Nothing is taken before the pack's content is there; this runs again when it lands.
    if (!pack) return;
    const taken = takePractice();
    const found = taken && practiceWayOf(taken.kind);
    const minigame = found && getMinigame(found.minigame);
    if (!found || !minigame?.hasContent(pack)) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- taken once on show, see above.
    setMinigameId(minigame.id);
    setView((v) => ({
      name: "duel",
      run: (v.name === "duel" ? v.run : 0) + 1,
      practice: { direction: found.direction ?? direction, itemIds: taken.itemIds },
    }));
  }, [pack, direction]);

  const inDuel = view.name === "duel" && pack != null;
  const play = (id: string) => {
    // Not before the pack's content is there: it says whether this minigame has anything to ask.
    if (!pack || !getMinigame(id).hasContent(pack)) return;
    setMinigameId(id);
    setView((v) => ({ name: "duel", run: (v.name === "duel" ? v.run : 0) + 1 }));
  };

  return (
    <PortalRoot
      className={inDuel ? styles.page : `${styles.page} ${n.singleScale}`}
      style={{ ...packVars(shell), ...(inDuel ? viewportHeightVar(viewportHeight) : {}) }}
    >
      <PackFonts pack={shell} />
      {!inDuel ? (
        menu({ pack: shell, content: pack, minigames, account, settings, lastId: minigameId, play, openSignIn })
      ) : (
        <Duel
          key={view.run}
          pack={pack}
          minigame={getMinigame(minigameId)}
          direction={view.practice?.direction ?? settings.direction}
          difficulty={settings.difficulty}
          practice={view.practice != null}
          practiceOnly={view.practice?.itemIds ?? null}
          onMenu={() => setView({ name: "menu" })}
          gameOverExtra={
            account.pending ? null : account.user ? (
              <div className={a.wordbookNudge}>
                <Link href="/wordbook" className={a.wordbookButton}>
                  <BookIcon className={a.wordbookIcon} />
                  {strings.wordbook.gameOverLink}
                </Link>
                <p className={a.nudgeText}>{strings.wordbook.gameOverNote}</p>
              </div>
            ) : (
              <div className={a.nudge}>
                <p className={a.nudgeText}>{strings.account.gameOverNudge}</p>
                <Button variant="outlined" className={a.nudgeButton} onClick={openSignIn}>
                  {strings.account.signIn}
                </Button>
              </div>
            )
          }
        />
      )}
      {signInOpen && <SignInDialog onClose={() => setSignInOpen(false)} onSignIn={account.signIn} />}
    </PortalRoot>
  );
}

/** One duel: the ready screen, the rounds and game over. A daily challenge is the day's fixed set. */
export function Duel({
  pack,
  minigame,
  direction,
  difficulty,
  practice,
  practiceOnly = null,
  daily = null,
  onMenu,
  gameOverExtra,
}: {
  pack: LanguagePack;
  minigame: Minigame;
  direction: Direction;
  difficulty: Difficulty;
  practice: boolean;
  /** A practice duel's filtered items: only these are drawn; null draws every missed item. */
  practiceOnly?: readonly string[] | null;
  /** Set for the daily challenge: the day whose set is asked. Keep it stable between renders. */
  daily?: DailyRun | null;
  onMenu: () => void;
  /** Not used by a daily challenge, which shows its streak instead. */
  gameOverExtra?: ReactNode;
}) {
  const opts: MinigameOptions = useMemo(() => ({ direction, difficulty }), [direction, difficulty]);
  const { state, fuseLit, settled, start, submit } = useDuel(pack, minigame, opts, practice, daily, practiceOnly);
  useDuelSounds({
    versus: false,
    phase: state.phase,
    count: state.count,
    fxKey: state.fxKey,
    outcome: state.outcome,
    fuseLit,
    lockedOut: false,
    // A guest or practice duel never has a new best, so it always ends on lose.
    result: state.phase === "gameOver" ? (state.newBest ? "win" : "lose") : null,
  });
  const lost = state.outcome != null && state.outcome.reason !== "correct";
  const Controls = minigame.Controls;
  // Matching pairs' tiles sit on the board under its fuse; the strip below is only for START at game over.
  const tilesOnBoard = state.round.board != null;
  // A finished daily challenge has nothing to play again: BACK to the hub replaces START.
  const controls =
    state.phase === "gameOver" && isDailyDone(state) ? (
      <Button variant="primary" className={styles.goldButton} autoFocus onClick={onMenu}>
        {strings.nav.back}
      </Button>
    ) : (
      <Controls
        pack={pack}
        round={state.round}
        phase={state.phase}
        outcome={state.outcome}
        onSubmit={submit}
        onStart={start}
      />
    );

  return (
    <main className={styles.screen}>
      {lost && <div key={state.fxKey} className={styles.hurtFlash} aria-hidden="true" />}
      <div className={styles.modeBar}>
        <Button className={styles.modeButton} aria-label={strings.menuAria} onClick={onMenu}>
          &lt; {strings.nav.back}
        </Button>
        <span className={styles.duelName}>{daily ? strings.daily.tag : (strings.modes[minigame.id] ?? minigame.id).toUpperCase()}</span>
        <SoundButton className={styles.modeSound} />
      </div>
      <div className={`${styles.board} ${lost ? styles.boardJolt : ""}`}>
        <Hud state={state} />
        <PromptBoard
          state={state}
          pack={pack}
          fuseLit={fuseLit}
          onStart={start}
          gameOverExtra={daily ? <DailyResult packId={pack.meta.id} ready={settled} asked={isDailyDone(state)} /> : gameOverExtra}
          grid={tilesOnBoard ? controls : undefined}
        />
        {(!tilesOnBoard || state.phase === "gameOver") && <div className={styles.controlStrip}>{controls}</div>}
      </div>
    </main>
  );
}
