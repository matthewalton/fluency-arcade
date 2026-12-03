import { strings } from "@/i18n/strings";

import { TrophyIcon } from "./TrophyIcon";
import { Button } from "./ui/Button";
import { MenuItem } from "./ui/Menu";

import a from "./account.module.css";

/** The account menu's VERSUS RECORD row, opening the versus record. */
export function VersusRecordRow({ onOpen }: { onOpen: () => void }) {
  return (
    <MenuItem asChild onSelect={onOpen}>
      <Button className={a.menuRow}>
        <TrophyIcon className={a.trophyIcon} />
        <span className={a.menuRowName}>{strings.versusRecord.title}</span>
        <span aria-hidden="true">&gt;</span>
      </Button>
    </MenuItem>
  );
}
