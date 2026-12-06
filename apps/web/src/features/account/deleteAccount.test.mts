/**
 * Unit tests for why an account delete failed, as the delete dialog says it.
 *
 *   pnpm test
 */
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { freshSessionFailureOf } from "./deleteAccount.ts";

describe("freshSessionFailureOf", () => {
  it("asks for a fresh sign-in when Better Auth says the session is too old", () => {
    assert.equal(freshSessionFailureOf("SESSION_EXPIRED"), "signInAgain");
  });

  it("reads any other error, or none, as a plain failure", () => {
    assert.equal(freshSessionFailureOf("FAILED_TO_DELETE_USER"), "failed");
    assert.equal(freshSessionFailureOf(undefined), "failed");
  });
});
