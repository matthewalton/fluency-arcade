/** OAuth providers offered on the sign-in panel, in the order shown (ADR 0006). */
export const PROVIDERS = ["google", "github", "discord"] as const;

export type ProviderId = (typeof PROVIDERS)[number];

/**
 * The offered providers among an account's linked provider ids, each once and
 * in the sign-in panel's order: the account page's sign-in methods.
 */
export function linkedProviders(providerIds: readonly string[]): ProviderId[] {
  return PROVIDERS.filter((id) => providerIds.includes(id));
}

/**
 * Whether a method gets UNLINK on the account page: it is linked and isn't
 * the last one, so the account keeps a way to sign in (Better Auth refuses
 * that unlink too).
 */
export function canUnlink(
  linked: readonly ProviderId[],
  provider: ProviderId,
): boolean {
  return linked.length > 1 && linked.includes(provider);
}
