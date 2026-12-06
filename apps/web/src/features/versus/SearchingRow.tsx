import Link from "next/link";
import { useTranslations } from "next-intl";

import { buttonClass } from "../../components/ui/Button";

import v from "./versus.module.css";

/** An open room's waiting line, in place of the room code: FINDING AN OPPONENT… and CANCEL, which leaves the room for the Versus area. */
export function SearchingRow({ onCancel }: { onCancel: () => void }) {
  const t = useTranslations();

  return (
    <div className={v.codeRow}>
      <span className={v.finding} role="status">
        {t("versus.finding")}
        <span className={v.findingDots} aria-hidden="true">
          {t("versus.findingDots")}
        </span>
      </span>
      <Link
        href="/versus"
        className={buttonClass(v.cancelButton, "outlined")}
        onClick={onCancel}
      >
        {t("versus.cancel")}
      </Link>
    </div>
  );
}
