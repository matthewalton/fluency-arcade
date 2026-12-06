import assert from "node:assert/strict";
import { test } from "node:test";

import { localProxyEndpoint, TEST_DATABASE_URL } from "./localProxy.ts";

test("the E2E test database is reached through Neon's local HTTP proxy", () => {
  assert.equal(
    localProxyEndpoint(TEST_DATABASE_URL),
    "http://db.localtest.me:4444/sql",
  );
});

test("a Neon database keeps Neon's own endpoint", () => {
  assert.equal(
    localProxyEndpoint(
      "postgresql://user:pw@ep-cool-name-123.eu-central-1.aws.neon.tech/neondb?sslmode=require",
    ),
    null,
  );
});

test("a URL that isn't one keeps Neon's own endpoint", () => {
  assert.equal(localProxyEndpoint("not a url"), null);
});
