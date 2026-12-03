"use client";

import Link from "next/link";
import { type ReactNode, useEffect, useLayoutEffect, useState } from "react";

import {
  COUNTDOWN_MS,
  DEFAULT_PACK_ID,
  PACK_PENDING_ATTR,
} from "@/config/game";
import type { DuelState } from "@/game/duel";
import { getVersusMinigame } from "@/game/minigames";
import type { VersusMinigameId } from "@/game/minigames/ids";
import { useVersusDuel } from "@/game/useVersusDuel";
import { useVersusRoom } from "@/game/useVersusRoom";
import {
  hasForfeitedMatch,
  otherSeat,
  type RoomSnapshot,
  type Seat,
  type VersusRound,
} from "@/game/versus";
import type { RoomSettings } from "@/game/versusRounds";
import { fill, strings } from "@/i18n/strings";
import { useDuelSounds } from "@/lib/useDuelSounds";
import { usePackContent } from "@/lib/usePackContent";
import { useViewportHeight, viewportHeightVar } from "@/lib/useViewportHeight";
import { getPackShell, listPacks } from "@/packs";
import type { LanguagePack, PackShell } from "@/packs/types";

import { LangSpan, Template } from "./LangSpan";
import { PackFonts } from "./PackFonts";
import { packVars } from "./packVars";
import { PromptBoard } from "./PromptBoard";
import { seatName } from "./seatName";
import { SoundButton } from "./SoundButton";
import { buttonClass } from "./ui/Button";
import { HeartRow } from "./ui/PixelHeart";
import { VersusOver } from "./VersusGameOver";
import { VersusOverBar } from "./VersusOverBar";
import { VersusWaiting } from "./VersusWaiting";

import styles from "./game.module.css";
import n from "./nav.module.css";
import v from "./versus.module.css";

const minigameName = (id: VersusMinigameId) =>
  (strings.modes[id] ?? id).toUpperCase();

/** A versus room at /versus/<code>: the waiting screen, then the race, then game over and rematches (ADR 0012). */
export function VersusScreen({ code }: { code: string }) {
  const room = useVersusRoom(code);
  const { state, now } = room;
  // The duel fits the visible height, so a phone keyboard doesn't push it off screen.
  const viewportHeight = useViewportHeight();
  const roomPackId =
    state.status === "ready" &&
    listPacks().some((p) => p.id === state.snapshot.packId)
      ? state.snapshot.packId
      : null;
  const pack = getPackShell(roomPackId ?? DEFAULT_PACK_ID);
  // Words and gaps load while the waiting screen shows, only for a room that is open.
  const content = usePackContent(roomPackId);

  // The room's pack is shown, not the one stored by the language step, so the page needn't wait for it.
  useLayoutEffect(() => {
    document.documentElement.removeAttribute(PACK_PENDING_ATTR);
  }, []);

  // The waiting screen holds until the countdown is due, or a player has left before it.
  const countdownAt =
    state.status === "ready" && state.snapshot.rounds[0]
      ? state.snapshot.rounds[0].startsAt - COUNTDOWN_MS
      : null;
  const forfeit = state.status === "ready" && hasForfeitedMatch(state.snapshot);
  const [inDuel, setInDuel] = useState(false);

  useEffect(() => {
    if (countdownAt == null || inDuel) {
      return;
    }

    const check = () => {
      if (now() >= countdownAt) {
        setInDuel(true);
      }
    };

    check();
    const id = window.setInterval(check, 50);

    return () => window.clearInterval(id);
  }, [countdownAt, inDuel, now]);

  let body: ReactNode;
  let waiting = false;

  if (state.status === "error" && state.error === "left") {
    body = (
      <RoomMessage
        title={strings.versus.youLeft}
        body={strings.versus.youLeftBody}
      />
    );
  } else if (state.status === "error") {
    body = (
      <RoomMessage
        title={
          state.error === "full"
            ? strings.versus.full
            : state.error === "missing"
              ? strings.versus.missing
              : strings.versus.joinFailed
        }
      />
    );
  } else if (state.status === "loading") {
    body = <RoomMessage title={strings.versus.connecting} quiet />;
  } else if (!inDuel && !forfeit) {
    waiting = true;
    body = (
      <VersusWaiting
        snapshot={state.snapshot}
        seat={state.seat}
        pack={pack}
        content={content}
        onChange={room.changeSettings}
        onLeave={room.leave}
      />
    );
  } else if (!content) {
    // The duel's words haven't arrived yet; the countdown is on screen again as soon as they do.
    body = <RoomMessage title={strings.versus.connecting} quiet />;
  } else {
    // A rematch is a fresh duel controller: fresh hearts and the countdown again.
    body = (
      <VersusDuel
        key={state.snapshot.match}
        snapshot={state.snapshot}
        seat={state.seat}
        pack={content}
        now={room.now}
        submit={room.submit}
        nudge={room.nudge}
        rematch={room.rematch}
        changeSettings={room.changeSettings}
        leave={room.leave}
      />
    );
  }

  return (
    // The waiting room takes the menu screens' size step; the duel keeps its own.
    <div
      className={`${styles.page} ${waiting ? n.menuScale : ""}`}
      style={{ ...packVars(pack), ...viewportHeightVar(viewportHeight) }}
    >
      <PackFonts pack={pack} />
      {body}
    </div>
  );
}

/** Back to the hub; `onLeave` gives up the seat first (leaving before a match is won loses it). */
function MenuLink({
  label = strings.menu,
  onLeave,
}: {
  label?: string;
  onLeave?: () => void;
}) {
  return (
    <Link
      href="/"
      className={buttonClass(`${styles.modeButton} ${v.menuLink}`)}
      aria-label={strings.menuAria}
      onClick={onLeave}
    >
      &lt; {label}
    </Link>
  );
}

/** A room that can't be opened, or is still loading. */
function RoomMessage({
  title,
  body = strings.versus.errorBody,
  quiet,
}: {
  title: string;
  body?: string;
  quiet?: boolean;
}) {
  return (
    <main className={v.wait}>
      <div className={styles.modeBar}>
        <MenuLink />
        <span className={styles.duelName}>{strings.versus.title}</span>
        <SoundButton className={styles.modeSound} />
      </div>
      <div className={v.message} role={quiet ? "status" : "alert"}>
        <h1 className={quiet ? v.messageQuiet : v.messageTitle}>{title}</h1>
        {!quiet && (
          <>
            <p className={v.messageBody}>{body}</p>
            <Link
              href="/"
              className={buttonClass(styles.goldButton, "primary")}
            >
              {strings.versus.backToMenu}
            </Link>
          </>
        )}
      </div>
    </main>
  );
}

/** The race: the solo duel board with the other player's hearts on the right. */
function VersusDuel({
  snapshot,
  seat,
  pack,
  now,
  submit,
  nudge,
  rematch,
  changeSettings,
  leave,
}: {
  snapshot: RoomSnapshot;
  seat: Seat;
  pack: LanguagePack;
  now: () => number;
  submit: (n: number, given: string) => Promise<void>;
  nudge: () => void;
  rematch: () => Promise<void>;
  changeSettings: (settings: RoomSettings) => Promise<void>;
  leave: () => void;
}) {
  const { state, fuseLit, current, locked, onSubmit } = useVersusDuel({
    snapshot,
    seat,
    now,
    submit,
    nudge,
  });

  useDuelSounds({
    versus: true,
    phase: state.phase,
    count: state.count,
    fxKey: state.fxKey,
    outcome: state.outcome,
    fuseLit,
    lockedOut: locked && current != null && current.answered.includes(seat),
    result:
      state.phase === "gameOver"
        ? snapshot.winner === seat
          ? "win"
          : "lose"
        : null,
  });
  const rivalName = seatName(snapshot, otherSeat(seat));
  const lost = state.phase === "resolving" && state.outcome?.loser === "you";
  // The match's own game and settings count: PLAYER 1 may change the room's for the rematch at game over.
  const [played] = useState(() => ({
    minigame: snapshot.minigame,
    settingsChanges: snapshot.settingsChanges,
  }));
  const changed =
    snapshot.settingsChanges === played.settingsChanges
      ? null
      : snapshot.minigame === played.minigame
        ? "settings"
        : "game";
  const { Controls } = getVersusMinigame(played.minigame);

  return (
    <main className={styles.screen}>
      {lost && (
        <div
          key={state.fxKey}
          className={styles.hurtFlash}
          aria-hidden="true"
        />
      )}
      <div className={styles.modeBar}>
        <MenuLink onLeave={leave} />
        <span className={styles.duelName}>
          {fill(strings.versus.titleMinigame, {
            minigame: minigameName(played.minigame),
          })}
        </span>
        <span className={v.roomTag}>
          <Template
            text={strings.versus.roomCode}
            values={{
              code: <span className={v.roomTagCode}>{snapshot.code}</span>,
            }}
          />
        </span>
        <SoundButton className={`${styles.modeSound} ${v.roomSound}`} />
      </div>
      <div className={`${styles.board} ${lost ? styles.boardJolt : ""}`}>
        <VersusHud state={state} rivalName={rivalName} />
        <PromptBoard
          state={state}
          pack={pack}
          fuseLit={fuseLit}
          onStart={() => {}}
          band={
            <VersusBand
              state={state}
              pack={pack}
              current={current}
              locked={locked}
              rivalName={rivalName}
            />
          }
          gameOverPanel={
            <VersusOver
              snapshot={snapshot}
              seat={seat}
              pack={pack}
              onChange={changeSettings}
            />
          }
        />
        <div className={styles.controlStrip}>
          {state.phase === "gameOver" ? (
            <VersusOverBar
              snapshot={snapshot}
              seat={seat}
              rematch={rematch}
              changed={changed}
              leave={leave}
            />
          ) : (
            <Controls
              pack={pack}
              round={state.round}
              phase={state.phase}
              outcome={state.outcome}
              onSubmit={onSubmit}
              locked={locked}
            />
          )}
        </div>
      </div>
    </main>
  );
}

/** Your hearts on the left, the other player's on the right (ADR 0005: solo draws stage progress there instead). */
function VersusHud({
  state,
  rivalName,
}: {
  state: DuelState;
  rivalName: string;
}) {
  const { hearts, maxHearts, outcome, fxKey, phase } = state;
  const breaking = (side: "you" | "rival") =>
    phase === "resolving" && outcome?.loser === side ? hearts[side] : null;

  return (
    <div className={`${styles.hud} ${v.hud}`}>
      <div className={styles.hudSide}>
        <span className={styles.hudLabel}>{strings.you}</span>
        <HeartRow
          count={hearts.you}
          max={maxHearts}
          color="var(--player)"
          breakingIndex={breaking("you")}
          fxKey={fxKey}
          label={fill(strings.heartsAria, {
            who: strings.you,
            n: hearts.you,
            max: maxHearts,
          })}
        />
      </div>
      <div className={`${styles.hudSide} ${v.rivalSide}`}>
        <HeartRow
          count={hearts.rival}
          max={maxHearts}
          color="var(--rival)"
          breakingIndex={breaking("rival")}
          fxKey={fxKey}
          label={fill(strings.heartsAria, {
            who: rivalName,
            n: hearts.rival,
            max: maxHearts,
          })}
        />
        <span className={v.rivalName}>{rivalName}</span>
      </div>
    </div>
  );
}

/** The band over the prompt: who got it first, or that nobody did, or that you're out of this round. */
function VersusBand({
  state,
  pack,
  current,
  locked,
  rivalName,
}: {
  state: DuelState;
  pack: PackShell;
  current: VersusRound | null;
  locked: boolean;
  rivalName: string;
}) {
  const target = pack.meta.target;
  let band: { tone: string; label: string; word: ReactNode } | null = null;
  const result = current?.result;

  if (state.phase === "resolving" && result && state.outcome) {
    const reveal = <LangSpan t={result.reveal} />;

    if (state.outcome.loser === "rival") {
      band = {
        tone: styles.bandRight,
        label: fill(strings.versus.youFirst, { rival: rivalName }),
        word: (
          <span lang={target.code} dir={target.dir}>
            {pack.feedback.correct}
          </span>
        ),
      };
    } else if (state.outcome.loser === "you") {
      band = {
        tone: styles.bandWrong,
        label: fill(strings.versus.rivalFirst, { rival: rivalName }),
        word: reveal,
      };
    } else {
      band = {
        tone: styles.bandStage,
        label:
          result.reason === "wrong"
            ? strings.versus.bothWrong
            : strings.versus.bothSlow,
        word: reveal,
      };
    }
  } else if (state.phase === "playing" && locked && current?.answered.length) {
    band = { tone: v.bandOut, label: strings.versus.lockedOut, word: null };
  }

  return (
    <div className={styles.bandSlot} role="status" aria-live="polite">
      {band && (
        <div
          key={`${state.phase}-${state.fxKey}-${band.label}`}
          className={`${styles.band} ${band.tone}`}
        >
          <span className={styles.bandLabel}>{band.label}</span>
          {band.word && <span className={styles.bandWord}>{band.word}</span>}
        </div>
      )}
    </div>
  );
}
