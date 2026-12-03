"use client";

import { customSessionClient } from "better-auth/client/plugins";
import { createAuthClient } from "better-auth/react";

import type { Auth } from "@/server/auth";

/**
 * Better Auth in the browser: session, social sign-in and sign-out. The
 * session carries the account's linked sign-in methods (`providers`).
 */
export const authClient = createAuthClient({
  plugins: [customSessionClient<Auth>()],
});
