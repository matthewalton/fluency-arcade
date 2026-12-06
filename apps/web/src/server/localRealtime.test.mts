import assert from "node:assert/strict";
import { afterEach, beforeEach, describe, it, mock } from "node:test";

import { grant, join, presentClients, publish } from "./localRealtime.ts";

/** A browser's line: every protocol message the stand-in sends it. */
function line() {
  const got: { action: number; [k: string]: unknown }[] = [];

  return {
    got,
    send: (m: object) => got.push(m as (typeof got)[number]),
  };
}

let n = 0;
/** A fresh channel per test, since the stand-in's state is per process. */
const channel = () => `versus:T${String(++n)}`;

describe("local realtime stand-in", () => {
  beforeEach(() => mock.timers.enable({ apis: ["setTimeout", "setInterval"] }));
  afterEach(() => mock.timers.reset());

  it("connects and attaches a granted line as its client, present on its channel", async () => {
    const ch = channel();
    const a = line();

    assert.ok(join(grant(ch, `${ch}:p1`), a.send));
    assert.deepEqual(
      a.got.map((m) => m.action),
      [4, 11],
    );
    assert.deepEqual(a.got[0].connectionDetails, {
      clientId: `${ch}:p1`,
      maxIdleInterval: 15_000,
    });
    assert.equal(a.got[1].channel, ch);
    assert.deepEqual(await presentClients(ch), new Set([`${ch}:p1`]));
  });

  it("refuses an unknown token, and a token used once already", () => {
    const ch = channel();
    const token = grant(ch, `${ch}:p1`);

    assert.equal(join("nope", line().send), null);
    assert.ok(join(token, line().send));
    assert.equal(join(token, line().send), null);
  });

  it("delivers a publish to every line on the channel, and only there", async () => {
    const ch = channel();
    const a = line();
    const elsewhere = line();

    join(grant(ch, `${ch}:p1`), a.send);
    join(grant(channel(), "other:p1"), elsewhere.send);
    await publish(ch, "room", { seq: 3 });

    assert.deepEqual(a.got.at(-1), {
      action: 15,
      channel: ch,
      messages: [{ name: "room", data: JSON.stringify({ seq: 3 }) }],
    });
    assert.equal(elsewhere.got.length, 2);
  });

  it("keeps a dropped client present for 15 seconds, then tells the others it left", async () => {
    const ch = channel();
    const stay = line();
    const leave = join(grant(ch, `${ch}:p2`), line().send);

    join(grant(ch, `${ch}:p1`), stay.send);
    leave?.();
    mock.timers.tick(14_999);
    assert.ok((await presentClients(ch)).has(`${ch}:p2`));

    mock.timers.tick(1);
    assert.deepEqual(await presentClients(ch), new Set([`${ch}:p1`]));
    assert.deepEqual(stay.got.at(-1), {
      action: 14,
      channel: ch,
      presence: [{ action: 3, clientId: `${ch}:p2` }],
    });
  });

  it("never shows a client that comes back within 15 seconds as gone", async () => {
    const ch = channel();
    const stay = line();

    join(grant(ch, `${ch}:p1`), stay.send);
    join(grant(ch, `${ch}:p2`), line().send)?.();
    mock.timers.tick(5_000);
    join(grant(ch, `${ch}:p2`), line().send);
    mock.timers.tick(20_000);

    assert.ok((await presentClients(ch)).has(`${ch}:p2`));
    assert.ok(!stay.got.some((m) => m.action === 14));
  });

  it("drops a token nobody uses within a minute", () => {
    const ch = channel();
    const token = grant(ch, `${ch}:p1`);

    mock.timers.tick(60_000);
    assert.equal(join(token, line().send), null);
  });

  it("sends a heartbeat inside the idle interval, until the line closes", () => {
    const ch = channel();
    const a = line();
    const close = join(grant(ch, `${ch}:p1`), a.send);

    mock.timers.tick(15_000);
    assert.ok(a.got.some((m) => m.action === 0));

    close?.();
    const sent = a.got.length;

    mock.timers.tick(60_000);
    assert.equal(a.got.length, sent);
  });
});
