/** OAuth providers offered on the sign-in panel, in the order shown (ADR 0006). */
export const PROVIDERS = ["google", "github", "discord", "apple"] as const;

export type ProviderId = (typeof PROVIDERS)[number];

/**
 * Providers shown only once their keys are set on the server, so a missing
 * key never shows a button that fails (#660). The others always show.
 */
const SHOWN_WHEN_SET_UP: readonly ProviderId[] = ["apple"];

/**
 * The providers the web's sign-in panel and account page show, in order,
 * given the ones set up on the server.
 */
export function shownProviders(setUp: readonly ProviderId[]): ProviderId[] {
  return PROVIDERS.filter(
    (id) => !SHOWN_WHEN_SET_UP.includes(id) || setUp.includes(id),
  );
}

/**
 * A way to sign in to an account: an OAuth provider, or `credential`, Better
 * Auth's id for email and password.
 */
export type SignInMethod = ProviderId | "credential";

const METHODS: readonly SignInMethod[] = [...PROVIDERS, "credential"];

/**
 * The offered methods among an account's linked provider ids, each once, in
 * the sign-in panel's order with email and password last: the account
 * page's sign-in methods.
 */
export function linkedMethods(providerIds: readonly string[]): SignInMethod[] {
  return METHODS.filter((id) => providerIds.includes(id));
}

/**
 * Whether a method gets UNLINK on the account page: it is linked and isn't
 * the last one, so the account keeps a way to sign in (Better Auth refuses
 * that unlink too).
 */
export function canUnlink(
  linked: readonly SignInMethod[],
  method: SignInMethod,
): boolean {
  return linked.length > 1 && linked.includes(method);
}
