"use client";

import { useId, useRef } from "react";

import { USERNAME } from "@/config/game";
import { strings } from "@/i18n/strings";

import { Button } from "./ui/Button";
import { Dialog } from "./ui/Dialog";
import { useUsernameSave } from "./useUsernameSave";

import a from "./account.module.css";

const s = strings.account.username;

/**
 * Changes the account's username, opened from the account menu's USERNAME
 * row. The server checks every rule; a name it refuses stays in the field
 * with the reason under it, and a saved one closes the dialog, the menu row
 * showing it at once.
 */
export function UsernameDialog({
  username,
  onClose,
}: {
  username: string;
  onClose: () => void;
}) {
  const field = useRef<HTMLInputElement>(null);
  const problemId = useId();
  const { failure, saving, save, clearFailure } = useUsernameSave(onClose);

  return (
    <Dialog
      title={s.title}
      closeLabel={strings.title.close}
      onClose={onClose}
      className={a.usernameDialog}
      initialFocus={field}
    >
      <form
        className={a.usernameForm}
        onSubmit={(e) => {
          e.preventDefault();
          save(field.current?.value ?? "");
        }}
      >
        <span data-focus-field>
          <input
            ref={field}
            className={a.usernameInput}
            aria-label={s.label}
            aria-invalid={failure ? true : undefined}
            aria-describedby={failure ? problemId : undefined}
            defaultValue={username}
            maxLength={USERNAME.max}
            autoComplete="off"
            autoCorrect="off"
            autoCapitalize="off"
            spellCheck={false}
            enterKeyHint="done"
            onFocus={(e) => e.currentTarget.select()}
            onChange={clearFailure}
          />
        </span>
        {failure && (
          <p id={problemId} className={a.error} role="alert">
            {s.problems[failure]}
          </p>
        )}
        <div className={a.dialogActions}>
          <Button
            variant="outlined"
            className={a.dialogCancel}
            disabled={saving}
            onClick={onClose}
          >
            {s.cancel}
          </Button>
          <Button
            type="submit"
            variant="primary"
            className={a.usernameSave}
            disabled={saving}
            aria-busy={saving || undefined}
          >
            {saving ? s.saving : s.save}
          </Button>
        </div>
      </form>
    </Dialog>
  );
}
