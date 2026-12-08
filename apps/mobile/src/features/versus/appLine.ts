import {
  ablySocketUrl,
  localStreamPath,
  type OpenLine,
} from "@fluency-arcade/core/lib/realtimeLine";
import { fetch } from "expo/fetch";

import { API_URL } from "@/features/account/authClient";

/**
 * Reads the local stand-in's Server-Sent Events with `expo/fetch`'s
 * streamed body: React Native has no `EventSource` (ADR 0022). Each event's
 * `data:` line goes to `onData`; the stream ending or failing is `onDown`,
 * unless the line was closed on purpose.
 */
async function readEvents(
  url: string,
  signal: AbortSignal,
  onData: (data: string) => void,
  onDown: () => void,
) {
  try {
    const response = await fetch(url, { signal });
    const reader = response.body?.getReader();

    if (!response.ok || !reader) {
      throw new Error(`${url}: ${String(response.status)}`);
    }

    const decoder = new TextDecoder();
    let buffered = "";
    let read = await reader.read();

    while (!read.done) {
      buffered += decoder.decode(read.value, { stream: true });
      const events = buffered.split("\n\n");

      buffered = events.pop() ?? "";

      for (const event of events) {
        for (const line of event.split("\n")) {
          if (line.startsWith("data: ")) {
            onData(line.slice("data: ".length));
          }
        }
      }

      read = await reader.read();
    }
  } catch {
    // Dropped or refused: `onDown` below reconnects with a fresh token.
  }

  if (!signal.aborted) {
    onDown();
  }
}

/**
 * Opens a grant's line in the app: Ably's WebSocket with React Native's own
 * `WebSocket` on the live site, or the local stand-in's event stream from
 * the server everywhere else.
 */
const openLine: OpenLine = (grant, onData, onDown) => {
  if (grant.via === "local") {
    const abort = new AbortController();

    void readEvents(
      `${API_URL}${localStreamPath(grant.token)}`,
      abort.signal,
      onData,
      onDown,
    );

    return { send: () => undefined, close: () => abort.abort() };
  }

  const ws = new WebSocket(ablySocketUrl(grant.token));

  ws.onmessage = (e: WebSocketMessageEvent) => {
    if (typeof e.data === "string") {
      onData(e.data);
    }
  };

  ws.onclose = onDown;
  ws.onerror = onDown;

  return {
    send: (data) => ws.send(data),
    close: () => {
      ws.onclose = null;
      ws.onmessage = null;
      ws.onerror = null;
      ws.close();
    },
  };
};

/**
 * The app's side of core's `listenToChannel`. The app has no error tracker
 * yet, so a fault is told at once, to nobody waiting.
 */
export const APP_LINE = {
  openLine,
  whenOnline: (tell: () => void) => {
    tell();

    return () => undefined;
  },
};
