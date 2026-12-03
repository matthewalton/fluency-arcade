import assert from "node:assert/strict";
import { test } from "node:test";

import { operatorFrom } from "./operator.ts";

const set = { OPERATOR_NAME: "Ada Example", OPERATOR_EMAIL: "ada@example.org" };

test("the operator is read from the env vars, in production too", () => {
  const operator = { name: "Ada Example", email: "ada@example.org" };

  assert.deepEqual(operatorFrom(set), operator);
  assert.deepEqual(
    operatorFrom({ ...set, VERCEL_ENV: "production" }),
    operator,
  );
});

test("outside production, missing or blank values fall back to placeholders", () => {
  const placeholder = { name: "Site operator", email: "contact@example.com" };

  assert.deepEqual(operatorFrom({}), placeholder);
  assert.deepEqual(
    operatorFrom({
      VERCEL_ENV: "preview",
      OPERATOR_NAME: "",
      OPERATOR_EMAIL: "  ",
    }),
    placeholder,
  );
});

test("a production build without either var fails, naming what is missing", () => {
  const production = { VERCEL_ENV: "production" };

  assert.throws(
    () => operatorFrom(production),
    /OPERATOR_NAME and OPERATOR_EMAIL/,
  );
  assert.throws(
    () => operatorFrom({ ...production, ...set, OPERATOR_NAME: " " }),
    /missing OPERATOR_NAME\./,
  );
  assert.throws(
    () => operatorFrom({ ...production, ...set, OPERATOR_EMAIL: undefined }),
    /missing OPERATOR_EMAIL\./,
  );
});
