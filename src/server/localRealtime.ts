/**
 * The local stand-in for Ably (ADR 0022): channels, presence and tokens kept
 * in this server process's memory, so development, demos and the browser
 * tests play Versus without Ably's account. It speaks the few messages of
 * Ably's realtime protocol the browser's line reads (`versusChannel.ts`), sent
 * as Server-Sent Events by `/api/realtime/[token]`, and attaches and enters
 * presence for the browser, which then never sends. One process only: fine for
 * `next dev` and `next start`, not for serverless instances. No `server-only`,
 * so `node --test` can load it.
 */

/** Ably protocol actions and presence actions, as `versusChannel.ts` reads them. */
const A = {
  heartbeat: 0,
  connected: 4,
  attached: 11,
  presence: 14,
  message: 15,
};
const LEAVE = 3;
/** As Ably: a dropped client stays present this long, so a quick reconnect never reads as leaving. */
const LINGER_MS = 15_000;
/** A token nobody opened a line with is dropped after this. */
const GRANT_TTL_MS = 60_000;
/** Ably's `maxIdleInterval`: a heartbeat at least this often keeps the browser's line from reconnecting. */
const IDLE_MS = 15_000;

type Send = (message: object) => void;

interface Member {
  lines: Set<Send>;
  linger?: ReturnType<typeof setTimeout>;
}

interface Hub {
  grants: Map<string, { channel: string; clientId: string }>;
  channels: Map<string, Map<string, Member>>;
}

// On globalThis, so the route handler and the server actions share it whatever bundles they load in.
const store = globalThis as typeof globalThis & { localRealtime?: Hub };
const hub: Hub = (store.localRealtime ??= {
  grants: new Map(),
  channels: new Map(),
});

const membersOf = (channel: string) => {
  let members = hub.channels.get(channel);

  if (!members) {
    members = new Map();
    hub.channels.set(channel, members);
  }

  return members;
};

const tell = (channel: string, message: object) => {
  for (const member of hub.channels.get(channel)?.values() ?? []) {
    for (const send of member.lines) {
      send(message);
    }
  }
};

/** A one-use token for `clientId` to listen and be present on `channel`, as Ably's token capability allows. */
export function grant(channel: string, clientId: string): string {
  const token = crypto.randomUUID();

  hub.grants.set(token, { channel, clientId });
  setTimeout(() => hub.grants.delete(token), GRANT_TTL_MS).unref();

  return token;
}

/**
 * Opens a line for a granted token: connects, attaches and enters presence,
 * and from then on passes it the channel's messages, presence leaves and a
 * heartbeat. Returns how to close the line, or null for a token it never gave
 * or already used.
 */
export function join(token: string, send: Send): (() => void) | null {
  const granted = hub.grants.get(token);

  if (!granted) {
    return null;
  }

  hub.grants.delete(token);
  const { channel, clientId } = granted;
  const members = membersOf(channel);
  const member = members.get(clientId) ?? { lines: new Set() };

  clearTimeout(member.linger);
  member.lines.add(send);
  members.set(clientId, member);
  send({
    action: A.connected,
    connectionDetails: { clientId, maxIdleInterval: IDLE_MS },
  });
  send({ action: A.attached, channel });
  const beat = setInterval(() => send({ action: A.heartbeat }), IDLE_MS);

  return () => {
    clearInterval(beat);
    member.lines.delete(send);

    if (member.lines.size > 0) {
      return;
    }

    member.linger = setTimeout(() => {
      members.delete(clientId);

      if (members.size === 0) {
        hub.channels.delete(channel);
      }

      tell(channel, {
        action: A.presence,
        channel,
        presence: [{ action: LEAVE, clientId }],
      });
    }, LINGER_MS);
  };
}

/** Publishes one message whose data is JSON to every line on the channel. */
export function publish(
  channel: string,
  name: string,
  data: unknown,
): Promise<void> {
  tell(channel, {
    action: A.message,
    channel,
    messages: [{ name, data: JSON.stringify(data) }],
  });

  return Promise.resolve();
}

/** The client ids present on a channel right now. */
export function presentClients(channel: string): Promise<Set<string>> {
  return Promise.resolve(new Set(hub.channels.get(channel)?.keys()));
}
