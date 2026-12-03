"use client";

import { useState } from "react";

import { canPickRandom, type GamePick } from "@/game/gameCards";
import type { VersusMinigameId } from "@/game/minigames/ids";
import { canDeal, shownTicks } from "@/game/versusRounds";
import { strings } from "@/i18n/strings";
import { useRandomGames } from "@/lib/randomGames";
import { useSoloSettings } from "@/lib/soloSettings";
import { useRoomActions } from "@/lib/useRoomActions";

import { AreaScreen } from "./AreaScreen";
import { GameCards } from "./GameCards";
import type { MenuProps } from "./MenuScreen";
import { PickSettings } from "./PickSettings";
import { Button } from "./ui/Button";
import { Panel } from "./ui/Panel";
import { VersusJoin } from "./VersusJoin";
import { RecordSlot } from "./VersusRecordSlot";

import ar from "./area.module.css";
import styles from "./game.module.css";
import g from "./versusPick.module.css";

const s = strings.versusArea;

/** `/versus`: the Versus area. */
export function VersusAreaScreen() {
  return (
    <AreaScreen screen="versus">
      {(props) => <VersusArea {...props} />}
    </AreaScreen>
  );
}

/**
 * The Versus area (round 37, VsPickD*): the game grid, and beside it the
 * settings panel that makes a room with the game, difficulty and direction
 * picked (the difficulty and direction are the Single player area's
 * remembered ones), or RANDOM with the games ticked on the grid (remembered
 * in this browser); under the panel, JOIN by code and the versus record (for
 * a guest, a line and SIGN IN). A minigame with nothing to deal at that
 * difficulty is greyed.
 */
function VersusArea({ pack, content, account, openSignIn }: MenuProps) {
  const { direction, difficulty, setDirection, setDifficulty } =
    useSoloSettings();
  const { remembered, remember } = useRandomGames();
  // The game picked last stays picked under RANDOM, for when RANDOM is pressed again.
  const [picked, setPicked] = useState<{
    game: VersusMinigameId;
    random: boolean;
  }>({ game: "word-strike", random: false });

  // Until the pack's words and gaps have loaded, every minigame is taken to be dealable.
  const dealable = (m: VersusMinigameId) =>
    !content || canDeal(content, { minigame: m, direction, difficulty });
  // Word Strike always has words at every difficulty.
  const game = dealable(picked.game) ? picked.game : "word-strike";
  const random = picked.random && canPickRandom(dealable);
  const ticked = shownTicks(content, { direction, difficulty }, remembered);
  const { busy, error, clearError, create, join } = useRoomActions({
    pack,
    // RANDOM's game is drawn by the server; Word Strike stands in for it here.
    minigame: random ? "word-strike" : game,
    random: random ? ticked : null,
    direction,
    difficulty,
  });

  return (
    <main className={g.area}>
      <section className={g.games} aria-labelledby="versus-game">
        <h2 id="versus-game" className={g.gamesTitle}>
          {strings.versus.game}
        </h2>
        <div className={g.scroll}>
          <GameCards
            value={random ? "random" : game}
            ticked={ticked}
            dealable={dealable}
            onPick={(p: GamePick) => {
              setPicked(
                p === "random"
                  ? { game, random: !random }
                  : { game: p, random: false },
              );
            }}
            onTick={(t) => {
              remember(t, dealable);
            }}
          />
        </div>
      </section>

      <div className={g.side}>
        <Panel className={g.panel} aria-labelledby="versus-create">
          <h2 id="versus-create" className={styles.srOnly}>
            {strings.versus.createTitle}
          </h2>
          <PickSettings
            pack={pack}
            difficulty={difficulty}
            direction={direction}
            showDirection={
              random ? ticked.includes("word-strike") : game === "word-strike"
            }
            onDifficulty={setDifficulty}
            onDirection={setDirection}
          >
            <Button
              variant="primary"
              className={g.go}
              disabled={busy != null}
              aria-busy={busy === "create" || undefined}
              onClick={() => void create()}
            >
              {busy === "create"
                ? strings.versus.working
                : strings.versus.createButton}
            </Button>
          </PickSettings>
        </Panel>

        <VersusJoin busy={busy} join={join} clearError={clearError} />

        {error && (
          <p className={ar.error} role="alert">
            {error}
          </p>
        )}

        <section
          className={`${ar.dark} ${ar.record} ${g.record}`}
          aria-labelledby="versus-record"
        >
          {account.pending ? (
            <h2 id="versus-record" className={ar.darkTitle}>
              {strings.versusRecord.title}
            </h2>
          ) : account.user ? (
            <RecordSlot key={account.user.id} />
          ) : (
            <div className={ar.guestRow}>
              <h2 id="versus-record" className={ar.darkTitle}>
                {strings.versusRecord.title}
              </h2>
              <p className={ar.darkBody}>{s.recordGuest}</p>
              <Button
                variant="outlined"
                className={ar.signIn}
                onClick={openSignIn}
              >
                {strings.account.signIn}
              </Button>
            </div>
          )}
        </section>
      </div>
    </main>
  );
}
