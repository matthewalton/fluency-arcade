/**
 * Unit tests for reading an account's linked sign-in methods.
 *
 *   pnpm test
 */
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { canUnlink, linkedMethods, shownProviders } from "./providers.ts";

describe("linkedMethods", () => {
  it("keeps the offered providers, in the sign-in panel's order", () => {
    assert.deepEqual(linkedMethods(["discord", "google"]), [
      "google",
      "discord",
    ]);
  });

  it("drops ids that aren't offered providers", () => {
    assert.deepEqual(linkedMethods(["github", "twitter"]), ["github"]);
  });

  it("lists the email and password method after the providers", () => {
    assert.deepEqual(linkedMethods(["credential", "github"]), [
      "github",
      "credential",
    ]);
  });

  it("lists a provider once, however many accounts it has", () => {
    assert.deepEqual(linkedMethods(["github", "github"]), ["github"]);
  });

  it("reads no accounts as no methods", () => {
    assert.deepEqual(linkedMethods([]), []);
  });
});

describe("canUnlink", () => {
  it("offers UNLINK on a linked method while another is linked", () => {
    assert.equal(canUnlink(["google", "github"], "github"), true);
  });

  it("never offers UNLINK on the only linked method", () => {
    assert.equal(canUnlink(["discord"], "discord"), false);
  });

  it("counts the email and password method as a way in", () => {
    assert.equal(canUnlink(["google", "credential"], "credential"), true);
    assert.equal(canUnlink(["credential"], "credential"), false);
  });

  it("offers no UNLINK on a method that isn't linked", () => {
    assert.equal(canUnlink(["google", "github"], "discord"), false);
  });
});

describe("shownProviders", () => {
  it("shows Apple last once it is set up on the server", () => {
    assert.deepEqual(shownProviders(["apple", "google"]), [
      "google",
      "github",
      "discord",
      "apple",
    ]);
  });

  it("leaves Apple out when it isn't set up, so no button fails", () => {
    assert.deepEqual(shownProviders(["google", "github", "discord"]), [
      "google",
      "github",
      "discord",
    ]);
  });

  it("keeps the other providers whether or not they are set up", () => {
    assert.deepEqual(shownProviders([]), ["google", "github", "discord"]);
  });
});
