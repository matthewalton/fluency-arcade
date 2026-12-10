/**
 * Unit tests for what the sign-in panel's email part shows after each request.
 *
 *   pnpm test
 */
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { afterEmailRequest, isEmailMode, isProblem } from "./emailPanel.ts";

describe("afterEmailRequest", () => {
  it("says to check your email after creating an account", () => {
    assert.deepEqual(afterEmailRequest("signUp", null), {
      mode: "signUp",
      notice: "checkEmail",
    });
  });

  it("says a link was sent after FORGOT PASSWORD?, whether or not the email has an account", () => {
    assert.deepEqual(afterEmailRequest("forgot", null), {
      mode: "forgot",
      notice: "linkSent",
    });
  });

  it("goes back to SIGN IN once a new password is saved", () => {
    assert.deepEqual(afterEmailRequest("reset", null), {
      mode: "signIn",
      notice: "passwordSaved",
    });
  });

  it("shows nothing more after signing in", () => {
    assert.deepEqual(afterEmailRequest("signIn", null), {
      mode: "signIn",
      notice: null,
    });
  });

  it("says the email and password don't match", () => {
    assert.deepEqual(afterEmailRequest("signIn", "INVALID_EMAIL_OR_PASSWORD"), {
      mode: "signIn",
      notice: "wrong",
    });
  });

  it("says to confirm the email first, which sends the link again", () => {
    assert.deepEqual(afterEmailRequest("signIn", "EMAIL_NOT_VERIFIED"), {
      mode: "signIn",
      notice: "confirmFirst",
    });
  });

  it("asks for a longer password", () => {
    assert.deepEqual(afterEmailRequest("signUp", "PASSWORD_TOO_SHORT"), {
      mode: "signUp",
      notice: "tooShort",
    });
    assert.deepEqual(afterEmailRequest("reset", "PASSWORD_TOO_SHORT"), {
      mode: "reset",
      notice: "tooShort",
    });
  });

  it("asks for a shorter password", () => {
    assert.deepEqual(afterEmailRequest("signUp", "PASSWORD_TOO_LONG"), {
      mode: "signUp",
      notice: "tooLong",
    });
  });

  it("says when the email isn't one", () => {
    assert.deepEqual(afterEmailRequest("signUp", "INVALID_EMAIL"), {
      mode: "signUp",
      notice: "badEmail",
    });
  });

  it("sends a player whose reset link ran out back to FORGOT PASSWORD?", () => {
    assert.deepEqual(afterEmailRequest("reset", "INVALID_TOKEN"), {
      mode: "forgot",
      notice: "linkExpired",
    });
  });

  it("says it didn't work for anything else, offline included", () => {
    assert.deepEqual(afterEmailRequest("forgot", "TOO_MANY_REQUESTS"), {
      mode: "forgot",
      notice: "failed",
    });
    assert.deepEqual(afterEmailRequest("signIn", undefined), {
      mode: "signIn",
      notice: "failed",
    });
  });
});

describe("isProblem", () => {
  it("tells problems from good news", () => {
    assert.equal(isProblem("wrong"), true);
    assert.equal(isProblem("failed"), true);
    assert.equal(isProblem("checkEmail"), false);
    assert.equal(isProblem("passwordSaved"), false);
  });
});

describe("isEmailMode", () => {
  it("reads the panel's states from a form field", () => {
    assert.equal(isEmailMode("signUp"), true);
    assert.equal(isEmailMode("reset"), true);
  });

  it("refuses anything else", () => {
    assert.equal(isEmailMode("admin"), false);
    assert.equal(isEmailMode(null), false);
  });
});
