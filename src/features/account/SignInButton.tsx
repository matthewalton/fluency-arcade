import { strings } from "@/i18n/strings";

import { PersonIcon } from "../../components/icons/PersonIcon";
import { Button } from "../../components/ui/Button";

import a from "./account.module.css";

/** A guest's top bar corner: SIGN IN, or a person icon on a phone. */
export function SignInButton({ onClick }: { onClick: () => void }) {
  return (
    <Button
      variant="outlined"
      className={a.signIn}
      aria-label={strings.account.signInAria}
      onClick={onClick}
    >
      <PersonIcon className={a.person} />
      <span className={a.signInLabel}>{strings.account.signIn}</span>
    </Button>
  );
}
