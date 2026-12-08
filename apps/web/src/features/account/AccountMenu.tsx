import type { DailyStatus } from "@fluency-arcade/core/features/daily/daily";
import { useTranslations } from "next-intl";

import { Button } from "../../components/ui/Button";
import { MenuItem } from "../../components/ui/Menu";
import { WordbookRow } from "../wordbook/WordbookRow";
import { AccountInitial } from "./AccountInitial";
import { AccountRow, DailyRow, LanguageRow, LeaderboardRow } from "./MenuRows";
import { SoundMenuRow } from "./SoundMenuRow";

import a from "./account.module.css";

/**
 * The account menu's contents (round 47, AcFinalMenu): the account's name,
 * on a phone the SOUND setting (round 54), then shortcuts to the
 * leaderboards, the Wordbook, the daily challenge, the language step and
 * the account page, then SIGN OUT. Everything in it is read with the page,
 * so it is complete the moment it opens.
 */
export function AccountMenu({
  name,
  missed,
  wordbookHref,
  daily,
  signOutFailed,
  onSignOut,
}: {
  name: string;
  /** The Wordbook row's missed count, read with the page. */
  missed: number | null;
  /** Where the Wordbook row leads (`useWordbookHref`). */
  wordbookHref: string;
  /** Today's daily challenge, read with the page. */
  daily: DailyStatus | null;
  /** The last sign-out didn't work: the player is still signed in. */
  signOutFailed: boolean;
  onSignOut: () => Promise<void>;
}) {
  const t = useTranslations();

  return (
    <>
      <div className={a.menuHead}>
        <AccountInitial name={name} large />
        <span className={a.menuName}>{name.toUpperCase()}</span>
      </div>
      <SoundMenuRow />
      <LeaderboardRow />
      <WordbookRow missed={missed} href={wordbookHref} />
      {daily && <DailyRow status={daily} />}
      <LanguageRow />
      <AccountRow />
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
        <Button variant="outlined" className={a.menuButton}>
          {t("account.signOut")}
        </Button>
      </MenuItem>
    </>
  );
}
