"use client";

import { useState } from "react";

import { VERSUS } from "@/config/game";
import type { useRoomActions } from "@/features/versus/useRoomActions";
import { cleanCode } from "@/features/versus/versus";
import { useStrings } from "@/i18n/StringsProvider";

import { Button } from "../../components/ui/Button";

import styles from "../duel/game.module.css";
import g from "./versusPick.module.css";

/** JOIN with a room code: the dark strip under the Versus area's create panel. */
export function VersusJoin({
  busy,
  join,
  clearError,
}: Pick<ReturnType<typeof useRoomActions>, "busy" | "join" | "clearError">) {
  const strings = useStrings();

  const [code, setCode] = useState("");

  return (
    <form
      className={g.join}
      aria-labelledby="versus-join"
      onSubmit={(e) => {
        e.preventDefault();
        void join(code);
      }}
    >
      <h2 id="versus-join" className={g.joinTitle}>
        {strings.versus.joinTitle}
      </h2>
      <label htmlFor="versus-code" className={styles.srOnly}>
        {strings.versus.codeLabel}
      </label>
      <span data-focus-field className={g.codeField}>
        <input
          id="versus-code"
          className={g.codeInput}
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
      </span>
      <Button
        type="submit"
        className={g.joinButton}
        disabled={busy != null || code.length === 0}
        aria-busy={busy === "join" || undefined}
      >
        {busy === "join" ? strings.versus.working : strings.versus.joinButton}
      </Button>
    </form>
  );
}
