import { fill, strings } from "@/i18n/strings";

import { PodiumIcon } from "./PodiumIcon";
import { Button } from "./ui/Button";
import { MenuItem } from "./ui/Menu";

import a from "./account.module.css";

/** The account menu's USERNAME row: the account's username, opening the dialog that changes it. */
export function UsernameRow({
  username,
  onOpen,
}: {
  username: string;
  onOpen: () => void;
}) {
  return (
    <MenuItem asChild onSelect={onOpen}>
      <Button
        className={a.menuRow}
        aria-label={fill(strings.account.username.rowAria, { name: username })}
      >
        <PodiumIcon className={a.podiumIcon} />
        <span className={a.menuRowName}>{strings.account.username.title}</span>
        <span className={a.menuRowValue}>{username}</span>
        <span aria-hidden="true">&gt;</span>
      </Button>
    </MenuItem>
  );
}
