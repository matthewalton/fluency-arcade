import { LOCAL_REALTIME_PATH, type RealtimeGrant } from "./realtime.ts";

/**
 * What went wrong with a browser's line to its Ably channel, in Ably's own
 * state names: `suspended` (down longer than Ably keeps a dropped client
 * present), `failed` (Ably refused the connection) or `attach-failed` (Ably
 * refused the channel).
 */
export type LineFault = "suspended" | "failed" | "attach-failed";

/** Ably's error code, when Ably refused; how long the line was down, when suspended. */
export interface FaultDetail {
  ablyCode?: number;
  downSeconds?: number;
}

/**
 * A client's line to an Ably channel (ADR 0012; a Versus room's, an Arena
 * match's), spoken in Ably's realtime protocol over a plain WebSocket, so
 * there is no SDK. The client listens for the server's snapshots and enters
 * the channel's presence, which is how the server knows this seat is still
 * here; it never publishes. The token comes from our server and allows only
 * that. A dropped connection (an expired token included) reconnects with a
 * fresh token after a short wait; Ably keeps a dropped seat present for 15
 * seconds, so a quick reconnect is never seen as leaving. Each kind of fault
 * is told once per visit, however many retries it takes. Off the live site
 * the same messages come from the local stand-in's event stream (ADR 0022).
 * Each app opens the socket or the stream its own way (`OpenLine`): the
 * browser with `WebSocket` and `EventSource`, the mobile app with React
 * Native's `WebSocket` and `expo/fetch` streaming.
 */
const RETRY_MS = 2_000;
/** Reconnect if nothing (not even a heartbeat) arrives for the server's idle interval plus this. */
const IDLE_GRACE_MS = 10_000;
/** How long Ably keeps a dropped seat present: down longer than this, the line counts as suspended. */
const SUSPENDED_MS = 15_000;

/** Ably's WebSocket address for a grant's token. */
export const ablySocketUrl = (token: string) =>
  `wss://realtime.ably.io/?v=2&format=json&heartbeats=true&access_token=${encodeURIComponent(token)}`;

/** The local stand-in's event stream for a grant's token, under the site's origin. */
export const localStreamPath = (token: string) =>
  `${LOCAL_REALTIME_PATH}/${encodeURIComponent(token)}`;

/** Ably protocol message actions used here. */
const A = {
  heartbeat: 0,
  connected: 4,
  disconnected: 6,
  closed: 8,
  error: 9,
  attach: 10,
  attached: 11,
  detached: 13,
  presence: 14,
  message: 15,
  sync: 16,
} as const;
/** Presence actions. */
const P = { enter: 2, leave: 3 } as const;

/** An open connection: Ably's WebSocket, or the local stand-in's event stream. */
interface Line {
  send: (data: string) => void;
  close: () => void;
}

/**
 * Opens the line a grant is for; `onData` gets each protocol message, `onDown`
 * a dropped line. The stand-in attaches and enters presence for the client,
 * so its line's `send` does nothing.
 */
export type OpenLine = (
  grant: RealtimeGrant,
  onData: (data: string) => void,
  onDown: () => void,
) => Line;

interface ProtocolMessage {
  action: number;
  channel?: string;
  connectionDetails?: { maxIdleInterval?: number };
  messages?: { name?: string; data?: unknown }[];
  presence?: { action: number; clientId?: string }[];
  error?: { code?: number };
}

/** Listens on `channel`, handing each message's name and data to `onMessage`; returns the stop function. */
export function listenToChannel(
  channel: string,
  getToken: () => Promise<RealtimeGrant | null>,
  handlers: {
    onMessage: (name: string | undefined, data: unknown) => void;
    /** Someone else's presence left the channel: the server may want to know. */
    onLeave: () => void;
    onOpen: (open: boolean) => void;
    /** Told once per kind of fault per visit. */
    onFault: (fault: LineFault, detail: FaultDetail) => void;
  },
  client: {
    openLine: OpenLine;
    /**
     * Runs `tell` once the client is online (now, if it is), so a fault is
     * told where it can reach the error tracker; returns what cancels a wait.
     */
    whenOnline: (tell: () => void) => () => void;
  },
): () => void {
  type Timer = ReturnType<typeof setTimeout>;
  let socket: Line | null = null;
  let retry: Timer | undefined;
  let idle: Timer | undefined;
  let idleMs = 15_000;
  let stopped = false;
  let lastAlive = Date.now();
  let suspended: Timer | undefined;
  let cancelOnline = () => {};
  const faulted = new Set<LineFault>();

  const fault = (kind: LineFault, detail: FaultDetail) => {
    if (!faulted.has(kind)) {
      faulted.add(kind);
      handlers.onFault(kind, detail);
    }
  };
  const toldSuspended = () => {
    fault("suspended", {
      downSeconds: Math.round((Date.now() - lastAlive) / 1000),
    });
  };
  // A player whose own network dropped can't reach the error tracker either, so it is told once they are back online.
  const suspend = () => {
    cancelOnline = client.whenOnline(toldSuspended);
  };

  const drop = () => {
    clearTimeout(idle);

    socket?.close();
    socket = null;

    handlers.onOpen(false);
  };

  const reconnect = () => {
    drop();

    if (stopped) {
      return;
    }

    retry = setTimeout(() => void connect(), RETRY_MS);
    // Silent since the last message: suspended once that is longer than Ably keeps the seat, unless the channel attaches first.
    suspended ??= setTimeout(
      suspend,
      Math.max(0, lastAlive + SUSPENDED_MS - Date.now()),
    );
  };

  /** Any message proves the line is alive; silence past the idle interval means it isn't. */
  const alive = () => {
    lastAlive = Date.now();
    clearTimeout(idle);
    idle = setTimeout(reconnect, idleMs + IDLE_GRACE_MS);
  };

  const send = (m: object) => socket?.send(JSON.stringify(m));

  const onMessage = (m: ProtocolMessage, mine: string | null) => {
    switch (m.action) {
      case A.connected:
        if (m.connectionDetails?.maxIdleInterval) {
          idleMs = m.connectionDetails.maxIdleInterval;
        }

        send({ action: A.attach, channel });
        break;
      case A.attached:
        if (m.channel !== channel) {
          break;
        }

        send({
          action: A.presence,
          channel,
          msgSerial: 0,
          presence: [{ action: P.enter }],
        });
        clearTimeout(suspended);
        suspended = undefined;
        handlers.onOpen(true);
        break;
      case A.message:
        for (const msg of m.messages ?? []) {
          try {
            handlers.onMessage(
              msg.name,
              typeof msg.data === "string" ? JSON.parse(msg.data) : msg.data,
            );
          } catch {
            // Not JSON; ignore it.
          }
        }

        break;
      case A.presence:
      case A.sync:
        if (
          m.presence?.some((p) => p.action === P.leave && p.clientId !== mine)
        ) {
          handlers.onLeave();
        }

        break;
      case A.error:
        fault(m.channel ? "attach-failed" : "failed", {
          ablyCode: m.error?.code,
        });
        reconnect();
        break;
      case A.detached:
        if (m.error) {
          fault("attach-failed", { ablyCode: m.error.code });
        }

        reconnect();
        break;
      case A.disconnected:
      case A.closed:
        reconnect();
        break;
    }
  };

  async function connect() {
    let grant: RealtimeGrant | null;

    try {
      grant = await getToken();
    } catch {
      grant = null;
    }

    if (stopped) {
      return;
    }

    if (!grant) {
      retry = setTimeout(() => void connect(), RETRY_MS);

      return;
    }

    // This seat's own presence id, so its own comings and goings are ignored.
    let mine: string | null = null;

    socket = client.openLine(
      grant,
      (data) => {
        alive();

        try {
          const m = JSON.parse(data) as ProtocolMessage & {
            connectionDetails?: { clientId?: string };
          };

          if (m.action === A.connected) {
            mine = m.connectionDetails?.clientId ?? null;
          }

          if (m.action !== A.heartbeat) {
            onMessage(m, mine);
          }
        } catch {
          // Not JSON; ignore it.
        }
      },
      reconnect,
    );
    alive();
  }

  void connect();

  return () => {
    stopped = true;
    clearTimeout(retry);
    clearTimeout(suspended);
    cancelOnline();
    drop();
  };
}
