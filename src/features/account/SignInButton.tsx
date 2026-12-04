import { useTranslations } from "next-intl";

import { PersonIcon } from "../../components/icons/PersonIcon";
import { Button } from "../../components/ui/Button";

import a from "./account.module.css";

/** A guest's top bar corner: SIGN IN, or a person icon on a phone. */
export function SignInButton({ onClick }: { onClick: () => void }) {
  const t = useTranslations();

  return (
    <Button
      variant="outlined"
      className={a.signIn}
      aria-label={t("account.signInAria")}
      onClick={onClick}
    >
      <PersonIcon className={a.person} />
      <span className={a.signInLabel}>{t("account.signIn")}</span>
    </Button>
  );
}
