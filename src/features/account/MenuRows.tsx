import Link from "next/link";
import { useTranslations } from "next-intl";
import type { ReactNode } from "react";

import { type DailyStatus, menuDaily } from "@/features/daily/daily";
import type { PackShell } from "@/packs/types";

import { AccountIcon } from "../../components/icons/AccountIcon";
import { FlameIcon } from "../../components/icons/FlameIcon";
import { LanguageIcon } from "../../components/icons/LanguageIcon";
import { PodiumIcon } from "../../components/icons/PodiumIcon";
import { MenuItem } from "../../components/ui/Menu";
import { PackFlag } from "../language/PackFlag";
import { LinkedTick } from "./LinkedTick";

import a from "./account.module.css";

/** One of the account menu's shortcuts: a link row with its icon, name, an optional value and `>`. */
function LinkRow({
  href,
  icon,
  name,
  value,
  label,
}: {
  href: string;
  icon: ReactNode;
  name: string;
  value?: ReactNode;
  /** The row's accessible name, when its value alone doesn't say what it is. */
  label?: string;
}) {
  return (
    <MenuItem asChild>
      <Link href={href} className={a.menuRow} aria-label={label}>
        {icon}
        <span className={a.menuRowName}>{name}</span>
        {value}
        <span aria-hidden="true">&gt;</span>
      </Link>
    </MenuItem>
  );
}

/** LEADERBOARD: the Gauntlet leaderboards. */
export function LeaderboardRow() {
  const t = useTranslations();

  return (
    <LinkRow
      href="/leaderboard"
      icon={<PodiumIcon className={a.podiumIcon} />}
      name={t("nav.leaderboard")}
    />
  );
}

/**
 * DAILY: today's daily challenge with the streak's day, or, once it is done,
 * a disabled row marked DONE that the arrow keys pass over.
 */
export function DailyRow({ status }: { status: DailyStatus }) {
  const t = useTranslations();
  const daily = menuDaily(status);

  if (daily.done) {
    return (
      <MenuItem
        disabled
        className={`${a.menuRow} ${a.menuRowDone}`}
        aria-label={t("account.menu.dailyDoneAria")}
      >
        <FlameIcon className={a.flameIcon} />
        <span className={a.menuRowName}>{t("daily.tag")}</span>
        <span className={a.linked}>
          <LinkedTick />
          {t("account.menu.dailyDone")}
        </span>
      </MenuItem>
    );
  }

  return (
    <LinkRow
      href="/daily"
      icon={<FlameIcon className={a.flameIcon} />}
      name={t("daily.tag")}
      value={
        daily.streak === null ? undefined : (
          <span className={a.menuRowValue}>
            {t("daily.day", { n: daily.streak })}
          </span>
        )
      }
    />
  );
}

/** LANGUAGE: the chosen pack's flag, leading to the language step. */
export function LanguageRow({ pack }: { pack: PackShell }) {
  const t = useTranslations();

  return (
    <LinkRow
      href="/language"
      icon={<LanguageIcon className={a.languageIcon} />}
      name={t("account.menu.language")}
      value={<PackFlag flag={pack.meta.flag} className={a.menuFlag} />}
      label={t("account.menu.languageAria", {
        language: pack.meta.target.name,
      })}
    />
  );
}

/** ACCOUNT: the account page, with the username, sign-in methods and DELETE ACCOUNT. */
export function AccountRow() {
  const t = useTranslations();

  return (
    <LinkRow
      href="/account"
      icon={<AccountIcon className={a.accountIcon} />}
      name={t("account.menu.account")}
    />
  );
}
