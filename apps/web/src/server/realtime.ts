import type { RealtimeGrant } from "@fluency-arcade/core/lib/realtime";

import * as ably from "./ably";
import * as local from "./localRealtime";

import "server-only";

/**
 * Realtime for Versus (ADR 0012, 0022). Ably only on the live site: every
 * client id that connects counts against the account's monthly active users,
 * so development, demos, previews and the browser tests use the local
 * stand-in (`localRealtime.ts`) and never reach Ably.
 */
export const onAbly = () => process.env.VERCEL_ENV === "production";

export const publish: typeof ably.publish = (...args) =>
  onAbly() ? ably.publish(...args) : local.publish(...args);

export const presentClients: typeof ably.presentClients = (channel) =>
  onAbly() ? ably.presentClients(channel) : local.presentClients(channel);

/** What a browser needs to listen and be present on `channel` as `clientId`, nothing else. */
export async function listenGrant(
  channel: string,
  clientId: string,
): Promise<RealtimeGrant> {
  return onAbly()
    ? {
        via: "ably",
        token: (await ably.subscribeToken(channel, clientId)).token,
      }
    : { via: "local", token: local.grant(channel, clientId) };
}
