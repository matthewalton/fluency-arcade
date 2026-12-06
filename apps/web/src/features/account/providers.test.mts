/**
 * Unit tests for reading an account's linked sign-in methods.
 *
 *   pnpm test
 */
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { canUnlink, linkedProviders } from "./providers.ts";

describe("linkedProviders", () => {
  it("keeps the offered providers, in the sign-in panel's order", () => {
    assert.deepEqual(linkedProviders(["discord", "google"]), [
      "google",
      "discord",
    ]);
  });

  it("drops ids that aren't offered providers, like the password account", () => {
    assert.deepEqual(linkedProviders(["credential", "github", "twitter"]), [
      "github",
    ]);
  });

  it("lists a provider once, however many accounts it has", () => {
    assert.deepEqual(linkedProviders(["github", "github"]), ["github"]);
  });

  it("reads no accounts as no methods", () => {
    assert.deepEqual(linkedProviders([]), []);
  });
});

describe("canUnlink", () => {
  it("offers UNLINK on a linked method while another is linked", () => {
    assert.equal(canUnlink(["google", "github"], "github"), true);
  });

  it("never offers UNLINK on the only linked method", () => {
    assert.equal(canUnlink(["discord"], "discord"), false);
  });

  it("offers no UNLINK on a method that isn't linked", () => {
    assert.equal(canUnlink(["google", "github"], "discord"), false);
  });
});
