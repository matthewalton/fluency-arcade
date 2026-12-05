import { useTranslations } from "next-intl";

import type { ProviderId } from "@/features/account/providers";
import type { LinkResult } from "@/features/account/useAccount";
import type { InterfaceLang } from "@/i18n/interfaceLang";

import { Button } from "../../components/ui/Button";
import { MenuItem } from "../../components/ui/Menu";
import { VersusRecordRow } from "../versus/VersusRecordRow";
import { WordbookRow } from "../wordbook/WordbookRow";
import { AccountInitial } from "./AccountInitial";
import { PlayerLangRow } from "./PlayerLangRow";
import { SignInMethods } from "./SignInMethods";
import { UsernameRow } from "./UsernameRow";

import a from "./account.module.css";

type AccountMenuProps = {
  name: string;
  username: string;
  playerLang: InterfaceLang;
  /** The saved note's id: it describes the menu, since a menu reads only its items. */
  noteId: string;
  /** The account's linked sign-in methods, from the session. */
  linked: ProviderId[];
  /** The Wordbook row's missed count, read with the page. */
  missed: number | null;
  /** Where the Wordbook row leads (`useWordbookHref`). */
  wordbookHref: string;
  linkResult: LinkResult | null;
  onLink: (provider: ProviderId) => Promise<boolean>;
  onOpenRecord: () => void;
  onOpenUsername: () => void;
  onOpenPlayerLang: () => void;
  /** The last sign-out didn't work: the player is still signed in. */
  signOutFailed: boolean;
  onSignOut: () => Promise<void>;
  onOpenDelete: () => void;
};

/**
 * The account menu's contents: the account's name, the Wordbook, versus
 * record, username and I SPEAK rows, the saved note, the sign-in methods, SIGN OUT and DELETE.
 */
export function AccountMenu({
  name,
  username,
  playerLang,
  noteId,
  linked,
  missed,
  wordbookHref,
  linkResult,
  onLink,
  onOpenRecord,
  onOpenUsername,
  onOpenPlayerLang,
  signOutFailed,
  onSignOut,
  onOpenDelete,
}: AccountMenuProps) {
  const t = useTranslations();

  return (
    <>
      <div className={a.menuHead}>
        <AccountInitial name={name} large />
        <span className={a.menuName}>{name.toUpperCase()}</span>
      </div>
      <WordbookRow missed={missed} href={wordbookHref} />
      <VersusRecordRow onOpen={onOpenRecord} />
      <UsernameRow username={username} onOpen={onOpenUsername} />
      <PlayerLangRow playerLang={playerLang} onOpen={onOpenPlayerLang} />
      <p id={noteId} className={a.menuNote}>
        {t("account.savedNote")}
      </p>
      <SignInMethods linked={linked} onLink={onLink} />
      {linkResult?.error && (
        <p className={a.linkError} role="alert">
          {t(
            linkResult.error === "taken"
              ? "account.linkTaken"
              : "account.linkFailed",
            {
              provider: t(`account.providers.${linkResult.provider}`),
            },
          )}
        </p>
      )}
      {signOutFailed && (
        <p className={a.linkError} role="alert">
          {t("account.signOutFailed")}
        </p>
      )}
      <MenuItem
        asChild
        // Stay open, so a sign-out that didn't work can say so.
        onSelect={(e) => {
          e.preventDefault();
          void onSignOut();
        }}
      >
        <Button variant="outlined" className={a.signOut}>
          {t("account.signOut")}
        </Button>
      </MenuItem>
      <MenuItem asChild onSelect={onOpenDelete}>
        <Button className={a.deleteItem}>{t("account.delete.menuItem")}</Button>
      </MenuItem>
    </>
  );
}
