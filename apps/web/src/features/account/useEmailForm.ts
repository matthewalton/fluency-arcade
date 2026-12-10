import {
  type EmailPanel,
  isEmailMode,
} from "@fluency-arcade/core/features/account/emailPanel";
import { useActionState } from "react";

import { emailRequest, field } from "./emailAuth";
import type { ResetReturn } from "./resetReturn";

/** The email form's state and the email last sent, which refills its field (React resets a form after its action). */
export type EmailFormState = { panel: EmailPanel; email: string };

/**
 * The sign-in panel's email form action: SIGN IN, CREATE ACCOUNT, FORGOT
 * PASSWORD? or, from the reset link, CHOOSE A NEW PASSWORD. A link between
 * those states submits the form with the state it opens in `switchTo`;
 * any other submit sends the request. Signing in calls `onSignedIn`; every
 * other answer shows its line.
 */
export function useEmailForm(
  reset: ResetReturn | null,
  onSignedIn: () => Promise<void>,
) {
  return useActionState(
    async (prev: EmailFormState, form: FormData): Promise<EmailFormState> => {
      // CHOOSE A NEW PASSWORD has no email field: keep the one before.
      const email = field(form, "email") || prev.email;
      const switchTo = form.get("switchTo");

      if (isEmailMode(switchTo)) {
        return { panel: { mode: switchTo, notice: null }, email };
      }

      const { mode } = prev.panel;
      const panel = await emailRequest(mode, form, reset?.token ?? null);

      if (mode === "signIn" && panel.notice === null) {
        await onSignedIn();
      }

      return { panel, email };
    },
    { panel: reset?.panel ?? { mode: "signIn", notice: null }, email: "" },
  );
}
