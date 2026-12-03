"use client";

import { useState } from "react";

import { VERSUS } from "@/config/game";
import {
  VERSUS_MINIGAME_IDS,
  type VersusMinigameId,
} from "@/game/minigames/ids";
import { cleanCode } from "@/game/versus";
import { canDeal } from "@/game/versusRounds";
import { fill, strings } from "@/i18n/strings";
import { useSoloSettings } from "@/lib/soloSettings";
import { useRoomActions } from "@/lib/useRoomActions";

import { AreaScreen } from "./AreaScreen";
import type { MenuProps } from "./MenuScreen";
import { DifficultySwitch, DirectionSwitch } from "./SettingsSwitches";
import { Button } from "./ui/Button";
import { Panel } from "./ui/Panel";
import { ToggleGroup } from "./ui/ToggleGroup";
import { RecordSlot } from "./VersusRecordSlot";

import ar from "./area.module.css";
import styles from "./game.module.css";
import t from "./title.module.css";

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
 * The Versus area (boards LayoutSetVersus*): make a room with the game,
 * difficulty and direction picked here (the difficulty and direction are the
 * Single player area's remembered ones), or join one by code; and the versus record in a strip under
 * both (for a guest, a line and SIGN IN). A minigame with nothing to deal at
 * that difficulty can't be picked.
 */
function VersusArea({ pack, content, account, openSignIn }: MenuProps) {
  const { direction, difficulty, setDirection, setDifficulty } =
    useSoloSettings();
  const [picked, setPicked] = useState<VersusMinigameId>("word-strike");
  const [code, setCode] = useState("");

  // Until the pack's words and gaps have loaded, every minigame is taken to be dealable.
  const dealable = (m: VersusMinigameId) =>
    !content || canDeal(content, { minigame: m, direction, difficulty });
  const minigame = dealable(picked) ? picked : "word-strike";
  // Word Strike always has words at every difficulty; a pack may lack gap sentences.
  const noGaps = !dealable("gap-guard");
  const { busy, error, clearError, create, join } = useRoomActions({
    pack,
    minigame,
    direction,
    difficulty,
  });

  return (
    <main className={`${ar.body} ${ar.versus}`}>
      <Panel className={ar.create} aria-labelledby="versus-create">
        <h2 id="versus-create" className={ar.panelTitle}>
          {strings.versus.createTitle}
        </h2>
        <ToggleGroup
          label={strings.modesLabel}
          options={VERSUS_MINIGAME_IDS}
          value={minigame}
          onValueChange={setPicked}
          isDisabled={(m) => !dealable(m)}
          className={ar.minigameGrid}
          optionClassName={() => ar.minigameOption}
          renderOption={(m) => strings.modes[m].toUpperCase()}
        />
        {/* The remembered difficulty and direction, shared with the Single player area; Gap Guard has no direction. */}
        <div className={`${t.settings} ${ar.roomSettings}`}>
          <DifficultySwitch value={difficulty} onChange={setDifficulty} />
          {minigame === "word-strike" && (
            <DirectionSwitch
              pack={pack}
              value={direction}
              onChange={setDirection}
            />
          )}
        </div>
        {noGaps && (
          <p className={ar.note}>
            {fill(strings.versus.noGaps, {
              difficulty: strings.difficulty.names[difficulty],
            })}
          </p>
        )}
        <Button
          variant="primary"
          className={ar.createButton}
          disabled={busy != null}
          aria-busy={busy === "create" || undefined}
          onClick={() => void create()}
        >
          {busy === "create"
            ? strings.versus.working
            : strings.versus.createButton}
        </Button>
      </Panel>

      <Panel className={ar.join} aria-labelledby="versus-join">
        <h2 id="versus-join" className={ar.panelTitle}>
          {strings.versus.joinTitle}
        </h2>
        <form
          className={ar.joinRow}
          onSubmit={(e) => {
            e.preventDefault();
            void join(code);
          }}
        >
          <label htmlFor="versus-code" className={styles.srOnly}>
            {strings.versus.codeLabel}
          </label>
          <input
            id="versus-code"
            className={ar.codeInput}
            value={code}
            onChange={(e) => {
              setCode(cleanCode(e.target.value));
              clearError();
            }}
            placeholder={strings.versus.codePlaceholder}
            maxLength={VERSUS.codeLength}
            autoComplete="off"
            autoCorrect="off"
            autoCapitalize="characters"
            spellCheck={false}
            enterKeyHint="go"
            onKeyDown={(e) => {
              // Never submit while an IME composition is in progress.
              if (
                e.key === "Enter" &&
                // eslint-disable-next-line @typescript-eslint/no-deprecated -- keyCode 229 is the only IME signal Safari gives on the committing Enter.
                (e.nativeEvent.isComposing || e.keyCode === 229)
              ) {
                e.preventDefault();
              }
            }}
          />
          <Button
            type="submit"
            className={ar.joinButton}
            disabled={busy != null || code.length === 0}
            aria-busy={busy === "join" || undefined}
          >
            {busy === "join"
              ? strings.versus.working
              : strings.versus.joinButton}
          </Button>
        </form>
      </Panel>

      {error && (
        <p className={ar.error} role="alert">
          {error}
        </p>
      )}

      <section
        className={`${ar.dark} ${ar.record}`}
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
    </main>
  );
}
