/**
 * Which server console lines the console capture leaves out: Node's own
 * runtime warnings, never a real `console.error` (#436).
 *
 *   pnpm test
 */
import assert from "node:assert/strict";
import { test } from "node:test";

import { NODE_WARNING } from "./sentry.ts";

test("a Node runtime warning is not reported", () => {
  for (const line of [
    "(node:7) ExperimentalWarning: vm.USE_MAIN_CONTEXT_DEFAULT_LOADER is an experimental feature and might change at any time",
    "(node:7) [DEP0040] DeprecationWarning: The `punycode` module is deprecated.",
    "(node:12) MaxListenersExceededWarning: Possible EventEmitter memory leak detected.",
    "(node:7) Warning: Setting the NODE_TLS_REJECT_UNAUTHORIZED environment variable to '0' is insecure.",
  ]) {
    assert.match(line, NODE_WARNING);
  }
});

test("a real console.error is still reported", () => {
  for (const line of [
    "Presence check failed: Error: connect ETIMEDOUT",
    "ExperimentalWarning: mentioned by the app, not printed by Node",
    "Session read failed (node:7) Warning: quoted inside a message",
  ]) {
    assert.doesNotMatch(line, NODE_WARNING);
  }
});
