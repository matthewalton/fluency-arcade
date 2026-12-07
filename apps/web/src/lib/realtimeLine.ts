import { LOCAL_REALTIME_PATH, type RealtimeGrant } from "@/lib/realtime";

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
 * A browser's line to an Ably channel (ADR 0012; a Versus room's, an Arena
 * match's), spoken in
 * Ably's realtime protocol over a plain WebSocket, so there is no SDK. The
 * browser listens for the server's snapshots and enters the channel's
 * presence, which is how the server knows this seat is still here; it never
 * publishes. The token comes from our server and allows only that. A dropped
 * connection (an expired token included) reconnects with a fresh token after
 * a short wait; Ably keeps a dropped seat present for 15 seconds, so a quick
 * reconnect is never seen as leaving. Each kind of fault is told once per
 * visit to Sentry, however many retries it takes. Off the live site the same
 * messages come from the local stand-in over Server-Sent Events (ADR 0022).
 */
const REALTIME = "wss://realtime.ably.io/";
const RETRY_MS = 2_000;
/** Reconnect if nothing (not even a heartbeat) arrives for the server's idle interval plus this. */
const IDLE_GRACE_MS = 10_000;
/** How long Ably keeps a dropped seat present: down longer than this, the line counts as suspended. */
const SUSPENDED_MS = 15_000;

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

/** Opens the line a grant is for; `onData` gets each protocol message, `onDown` a dropped line. */
function openLine(
  grant: RealtimeGrant,
  onData: (data: string) => void,
  onDown: () => void,
): Line {
  if (grant.via === "local") {
    const events = new EventSource(
      `${LOCAL_REALTIME_PATH}/${encodeURIComponent(grant.token)}`,
    );

    events.onmessage = (e: MessageEvent<string>) => onData(e.data);
    // EventSource would retry with the spent token; `onDown` reconnects with a fresh one.
    events.onerror = onDown;

    // The stand-in attaches and enters presence for the browser, so there is nothing to send.
    return { send: () => undefined, close: () => events.close() };
  }

  const ws = new WebSocket(
    `${REALTIME}?v=2&format=json&heartbeats=true&access_token=${encodeURIComponent(grant.token)}`,
  );

  ws.onmessage = (e: MessageEvent<string>) => onData(e.data);
  ws.onclose = ws.onerror = onDown;

  return {
    send: (data) => ws.send(data),
    close: () => {
      ws.onclose = ws.onmessage = ws.onerror = null;
      ws.close();
    },
  };
}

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
): () => void {
  let socket: Line | null = null;
  let retry: number | undefined;
  let idle: number | undefined;
  let idleMs = 15_000;
  let stopped = false;
  let lastAlive = Date.now();
  let suspended: number | undefined;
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
  // A player whose own network dropped can't reach Sentry either, so it is told once they are back online.
  const suspend = () => {
    if (navigator.onLine) {
      toldSuspended();
    } else {
      window.addEventListener("online", toldSuspended, { once: true });
    }
  };

  const drop = () => {
    window.clearTimeout(idle);

    socket?.close();
    socket = null;

    handlers.onOpen(false);
  };

  const reconnect = () => {
    drop();

    if (stopped) {
      return;
    }

    retry = window.setTimeout(() => void connect(), RETRY_MS);
    // Silent since the last message: suspended once that is longer than Ably keeps the seat, unless the channel attaches first.
    suspended ??= window.setTimeout(
      suspend,
      Math.max(0, lastAlive + SUSPENDED_MS - Date.now()),
    );
  };

  /** Any message proves the line is alive; silence past the idle interval means it isn't. */
  const alive = () => {
    lastAlive = Date.now();
    window.clearTimeout(idle);
    idle = window.setTimeout(reconnect, idleMs + IDLE_GRACE_MS);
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
        window.clearTimeout(suspended);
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
      retry = window.setTimeout(() => void connect(), RETRY_MS);

      return;
    }

    // This seat's own presence id, so its own comings and goings are ignored.
    let mine: string | null = null;

    socket = openLine(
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
    window.clearTimeout(retry);
    window.clearTimeout(suspended);
    window.removeEventListener("online", toldSuspended);
    drop();
  };
}
