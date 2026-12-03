import { useState, useTransition } from "react";

import { changeUsername, type UsernameFailure } from "@/server/username";

/**
 * Saving a username from its dialog: why the last try wasn't saved, if it
 * wasn't, and whether a save is under way. A saved one calls `onSaved`.
 */
export function useUsernameSave(onSaved: () => void) {
  const [failure, setFailure] = useState<UsernameFailure | null>(null);
  const [saving, startSaving] = useTransition();

  const save = (username: string) => {
    startSaving(async () => {
      let result: UsernameFailure | null;

      try {
        result = await changeUsername(username);
      } catch {
        result = "failed";
      }

      if (result) {
        setFailure(result);
      } else {
        onSaved();
      }
    });
  };

  return { failure, saving, save, clearFailure: () => setFailure(null) };
}
