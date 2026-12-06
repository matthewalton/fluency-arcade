/**
 * How a browser listens to a channel (ADR 0022): with an Ably token on the
 * live site, or with the local stand-in's token everywhere else, streamed
 * from `LOCAL_REALTIME_PATH/<token>`.
 */
export interface RealtimeGrant {
  via: "ably" | "local";
  token: string;
}

export const LOCAL_REALTIME_PATH = "/api/realtime";
