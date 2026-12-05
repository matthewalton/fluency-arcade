import { useTranslations } from "next-intl";

import { PodiumIcon } from "../../components/icons/PodiumIcon";
import { Button } from "../../components/ui/Button";
import { MenuItem } from "../../components/ui/Menu";

import a from "./account.module.css";

/** The account menu's USERNAME row: the account's username, opening the dialog that changes it. */
export function UsernameRow({
  username,
  onOpen,
}: {
  username: string;
  onOpen: () => void;
}) {
  const t = useTranslations();

  return (
    <MenuItem asChild onSelect={onOpen}>
      <Button
        className={a.menuRow}
        aria-label={t("account.username.rowAria", { name: username })}
      >
        <PodiumIcon className={a.menuRowIcon} />
        <span className={a.menuRowName}>{t("account.username.title")}</span>
        <span className={a.menuRowValue}>{username}</span>
        <span aria-hidden="true">&gt;</span>
      </Button>
    </MenuItem>
  );
}
