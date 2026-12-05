"use client";

import { unstable_rethrow } from "next/navigation";
import { useTranslations } from "next-intl";
import { useActionState, useState } from "react";

import {
  INTERFACE_LANG_IDS,
  type InterfaceLang,
  ownLanguageName,
} from "@/i18n/interfaceLang";

import { Button } from "../../components/ui/Button";
import { Dialog } from "../../components/ui/Dialog";
import { ToggleGroup } from "../../components/ui/ToggleGroup";
import { changePlayerLang } from "./server/playerLang";

import a from "./account.module.css";

/**
 * Changes the account's **player language**, opened from the account menu's
 * I SPEAK row: one of the player languages, each in its own words, and SAVE.
 * Saved, the dialog closes; if the chosen pack isn't taught from the new
 * language, the server sends the player to the language step instead.
 */
export function PlayerLangDialog({
  playerLang,
  onClose,
}: {
  playerLang: InterfaceLang;
  onClose: () => void;
}) {
  const t = useTranslations();
  const [picked, setPicked] = useState(playerLang);
  const [failed, save, saving] = useActionState(async () => {
    let saved: boolean;

    try {
      saved = await changePlayerLang(picked);
    } catch (error) {
      // The save's redirect to the language step is Next's to handle, not a failure.
      unstable_rethrow(error);
      saved = false;
    }

    if (saved) {
      onClose();
    }

    return !saved;
  }, false);

  return (
    <Dialog
      title={t("account.playerLang.title")}
      closeLabel={t("title.close")}
      onClose={onClose}
      className={a.usernameDialog}
    >
      <form className={a.usernameForm} action={save}>
        <ToggleGroup
          label={t("account.playerLang.label")}
          options={INTERFACE_LANG_IDS}
          value={picked}
          onValueChange={setPicked}
          renderOption={(lang) => (
            <span lang={lang}>{ownLanguageName(lang)}</span>
          )}
        />
        {failed && (
          <p className={a.error} role="alert">
            {t("account.playerLang.failed")}
          </p>
        )}
        <div className={a.dialogActions}>
          <Button
            variant="outlined"
            className={a.dialogCancel}
            disabled={saving}
            onClick={onClose}
          >
            {t("account.username.cancel")}
          </Button>
          <Button
            type="submit"
            variant="primary"
            className={a.usernameSave}
            disabled={saving}
            aria-busy={saving || undefined}
          >
            {saving ? t("account.username.saving") : t("account.username.save")}
          </Button>
        </div>
      </form>
    </Dialog>
  );
}
