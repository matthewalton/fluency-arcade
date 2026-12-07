import {
  ablySocketUrl,
  localStreamPath,
  type OpenLine,
} from "@fluency-arcade/core/lib/realtimeLine";

/** Opens a grant's line in the browser: Ably's WebSocket, or the local stand-in's Server-Sent Events. */
const openLine: OpenLine = (grant, onData, onDown) => {
  if (grant.via === "local") {
    const events = new EventSource(localStreamPath(grant.token));

    events.onmessage = (e: MessageEvent<string>) => onData(e.data);
    // EventSource would retry with the spent token; `onDown` reconnects with a fresh one.
    events.onerror = onDown;

    return { send: () => undefined, close: () => events.close() };
  }

  const ws = new WebSocket(ablySocketUrl(grant.token));

  ws.onmessage = (e: MessageEvent<string>) => onData(e.data);
  ws.onclose = ws.onerror = onDown;

  return {
    send: (data) => ws.send(data),
    close: () => {
      ws.onclose = ws.onmessage = ws.onerror = null;
      ws.close();
    },
  };
};

/** The browser's side of core's `listenToChannel`: how it opens a line, and when it is back online. */
export const BROWSER_LINE = {
  openLine,
  whenOnline: (tell: () => void) => {
    if (navigator.onLine) {
      tell();

      return () => undefined;
    }

    window.addEventListener("online", tell, { once: true });

    return () => window.removeEventListener("online", tell);
  },
};
