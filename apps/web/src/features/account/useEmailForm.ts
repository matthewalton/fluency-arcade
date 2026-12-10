import type {
  EmailMode,
  EmailPanel,
} from "@fluency-arcade/core/features/account/emailPanel";
import { useState } from "react";

import { emailRequest } from "./emailAuth";
import type { ResetReturn } from "./resetReturn";

/** The email form's state and the email last sent, which refills its field (React resets a form after its action). */
type EmailFormState = { panel: EmailPanel; email: string };

export type EmailForm = EmailFormState & {
  submit: (form: FormData) => Promise<void>;
  switchTo: (mode: EmailMode) => void;
};

/**
 * The sign-in panel's email form: SIGN IN, CREATE ACCOUNT, FORGOT PASSWORD?
 * or, from the reset link, CHOOSE A NEW PASSWORD. Signing in calls
 * `onSignedIn`; every other answer shows its line.
 */
export function useEmailForm(
  reset: ResetReturn | null,
  onSignedIn: () => Promise<void>,
): EmailForm {
  const [state, setState] = useState<EmailFormState>({
    panel: reset?.panel ?? { mode: "signIn", notice: null },
    email: "",
  });

  const submit = async (form: FormData) => {
    const { mode } = state.panel;
    const panel = await emailRequest(mode, form, reset?.token ?? null);

    if (mode === "signIn" && panel.notice === null) {
      await onSignedIn();

      return;
    }

    const email = form.get("email");

    setState({
      panel,
      email: typeof email === "string" ? email : state.email,
    });
  };

  const switchTo = (mode: EmailMode) => {
    setState((s) => ({ ...s, panel: { mode, notice: null } }));
  };

  return { ...state, submit, switchTo };
}
