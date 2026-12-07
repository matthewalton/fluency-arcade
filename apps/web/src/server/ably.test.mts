/**
 * When Ably refuses a call, the thrown error carries Ably's own error code and
 * message, so Sentry tells a capability refusal from a bad key. `fetch` is
 * mocked: tests never call live Ably.
 *
 *   pnpm test
 */
import assert from "node:assert/strict";
import { register } from "node:module";
import { afterEach, describe, it, mock } from "node:test";

// `ably.ts` is server-only code; resolve the marker as a server component would.
// Only here: a suite-wide `--conditions=react-server` would load React's server
// build for the hook tests, which then fail.
register(
  `data:text/javascript,${encodeURIComponent(`
    export const resolve = (specifier, context, next) =>
      next(specifier, specifier === "server-only"
        ? { ...context, conditions: [...context.conditions, "react-server"] }
        : context);
  `)}`,
);
process.env.ABLY_API_KEY = "app.key:secret";

const { presentClients, publish, subscribeToken } = await import("./ably.ts");

function answer(status: number, body: string) {
  mock.method(globalThis, "fetch", () =>
    Promise.resolve(new Response(body, { status })),
  );
}

const refusal = JSON.stringify({
  error: {
    code: 40160,
    statusCode: 401,
    message: "Action not permitted by key capability",
  },
});

afterEach(() => {
  mock.restoreAll();
});

describe("a refused Ably call", () => {
  it("names Ably's code and message for a token request", async () => {
    answer(401, refusal);
    await assert.rejects(subscribeToken("arena:abc", "seat"), {
      message:
        "Ably token request failed: 401 (40160: Action not permitted by key capability)",
    });
  });

  it("names Ably's code and message for a publish", async () => {
    answer(401, refusal);
    await assert.rejects(publish("arena:abc", "room", {}), {
      message:
        "Ably publish failed: 401 (40160: Action not permitted by key capability)",
    });
  });

  it("names Ably's code and message for a presence read", async () => {
    answer(401, refusal);
    await assert.rejects(presentClients("arena:abc"), {
      message:
        "Ably presence failed: 401 (40160: Action not permitted by key capability)",
    });
  });

  it("falls back to the status when the body isn't JSON", async () => {
    answer(502, "<html>Bad gateway</html>");
    await assert.rejects(subscribeToken("arena:abc", "seat"), {
      message: "Ably token request failed: 502",
    });
  });

  it("falls back to the status when the JSON isn't Ably's error", async () => {
    answer(500, JSON.stringify({ oops: true }));
    await assert.rejects(publish("arena:abc", "room", {}), {
      message: "Ably publish failed: 500",
    });
  });
});
