/**
 * Unit tests for why an account delete failed, as the delete dialog says it.
 *
 *   pnpm test
 */
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { deleteFailureOf } from "./deleteAccount.ts";

describe("deleteFailureOf", () => {
  it("asks for a fresh sign-in when Better Auth says the session is too old", () => {
    assert.equal(deleteFailureOf("SESSION_EXPIRED"), "signInAgain");
  });

  it("reads any other error, or none, as a plain failure", () => {
    assert.equal(deleteFailureOf("FAILED_TO_DELETE_USER"), "failed");
    assert.equal(deleteFailureOf(undefined), "failed");
  });
});
