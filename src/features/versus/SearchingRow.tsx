import Link from "next/link";

import { useStrings } from "@/i18n/StringsProvider";

import { buttonClass } from "../../components/ui/Button";

import v from "./versus.module.css";

/** An open room's waiting line, in place of the room code: FINDING AN OPPONENT… and CANCEL, which leaves the room for the Versus area. */
export function SearchingRow({ onCancel }: { onCancel: () => void }) {
  const strings = useStrings();

  return (
    <div className={v.codeRow}>
      <span className={v.finding} role="status">
        {strings.versus.finding}
        <span className={v.findingDots} aria-hidden="true">
          {strings.versus.findingDots}
        </span>
      </span>
      <Link
        href="/versus"
        className={buttonClass(v.cancelButton, "outlined")}
        onClick={onCancel}
      >
        {strings.versus.cancel}
      </Link>
    </div>
  );
}
