import { useStrings } from "@/i18n/StringsProvider";

import { TrophyIcon } from "../../components/icons/TrophyIcon";
import { Button } from "../../components/ui/Button";
import { MenuItem } from "../../components/ui/Menu";

import a from "../account/account.module.css";

/** The account menu's VERSUS RECORD row, opening the versus record. */
export function VersusRecordRow({ onOpen }: { onOpen: () => void }) {
  const strings = useStrings();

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
