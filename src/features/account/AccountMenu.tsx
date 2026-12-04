import type { ProviderId } from "@/features/account/providers";
import type { LinkResult } from "@/features/account/useAccount";
import { fill } from "@/i18n/fill";
import { useStrings } from "@/i18n/StringsProvider";

import { Button } from "../../components/ui/Button";
import { MenuItem } from "../../components/ui/Menu";
import { VersusRecordRow } from "../versus/VersusRecordRow";
import { WordbookRow } from "../wordbook/WordbookRow";
import { AccountInitial } from "./AccountInitial";
import { SignInMethods } from "./SignInMethods";
import { UsernameRow } from "./UsernameRow";

import a from "./account.module.css";

/**
 * The account menu's contents: the account's name, the Wordbook, versus
 * record and username rows, the saved note, the sign-in methods, SIGN OUT and DELETE.
 */
export function AccountMenu({
  name,
  username,
  noteId,
  linked,
  missed,
  wordbookHref,
  linkResult,
  onLink,
  onOpenRecord,
  onOpenUsername,
  signOutFailed,
  onSignOut,
  onOpenDelete,
}: {
  name: string;
  username: string;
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
  /** The last sign-out didn't work: the player is still signed in. */
  signOutFailed: boolean;
  onSignOut: () => Promise<void>;
  onOpenDelete: () => void;
}) {
  const strings = useStrings();

  return (
    <>
      <div className={a.menuHead}>
        <AccountInitial name={name} large />
        <span className={a.menuName}>{name.toUpperCase()}</span>
      </div>
      <WordbookRow missed={missed} href={wordbookHref} />
      <VersusRecordRow onOpen={onOpenRecord} />
      <UsernameRow username={username} onOpen={onOpenUsername} />
      <p id={noteId} className={a.menuNote}>
        {strings.account.savedNote}
      </p>
      <SignInMethods linked={linked} onLink={onLink} />
      {linkResult?.error && (
        <p className={a.linkError} role="alert">
          {fill(
            linkResult.error === "taken"
              ? strings.account.linkTaken
              : strings.account.linkFailed,
            {
              provider: strings.account.providers[linkResult.provider],
            },
          )}
        </p>
      )}
      {signOutFailed && (
        <p className={a.linkError} role="alert">
          {strings.account.signOutFailed}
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
          {strings.account.signOut}
        </Button>
      </MenuItem>
      <MenuItem asChild onSelect={onOpenDelete}>
        <Button className={a.deleteItem}>
          {strings.account.delete.menuItem}
        </Button>
      </MenuItem>
    </>
  );
}
