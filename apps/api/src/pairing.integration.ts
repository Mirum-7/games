import { expect, test } from "bun:test";
import { createHash } from "node:crypto";
import { createApp } from "./index";
import { db } from "./store";

const origin = "https://games.test";
const app = createApp(db, origin);

function post(path: string, body: object, cookie = "") {
  return app.handle(new Request(origin + "/api/v1/" + path, {
    method: "POST",
    headers: { origin, cookie, "content-type": "application/json" },
    body: JSON.stringify(body),
  }));
}

async function device(code: string) {
  const response = await post("sessions", {});
  expect(response.ok).toBe(true);
  const cookie = response.headers.get("set-cookie")!.split(";")[0];
  expect(cookie).toMatch(/^__Host-session=[a-f0-9]+$/);
  const tokenHash = createHash("sha256").update(cookie.split("=")[1]).digest("hex");
  const session = await db.session.findUniqueOrThrow({ where: { tokenHash } });
  return {
    session,
    act(action: string, payload: object = {}, commandId = crypto.randomUUID()) {
      return post("rooms/" + code + "/actions", { commandId, action, payload }, cookie);
    },
  };
}

async function setup(code: string) {
  const display = await device(code);
  const room = await db.room.create({
    data: {
      code,
      hostId: "leader",
      members: { create: { id: "leader", identityId: display.session.guestId } },
      devices: { create: { memberId: "leader", sessionId: display.session.id, mode: "DISPLAY" } },
    },
  });
  const start = await display.act("pairing.start");
  expect(start.ok).toBe(true);
  const { token, requestId } = await start.json();
  return { roomId: room.id, display, token, requestId };
}

async function denied(response: Response) {
  expect([403, 409, 410]).toContain(response.status);
  expect(await response.json()).toMatchObject({ ok: false });
}

test("only the initiating display can authorize the winning scan, exactly once", async () => {
  const code = "PAIRAA";
  const { roomId, display, token, requestId } = await setup(code);
  const phones = await Promise.all([device(code), device(code)]);
  const scans = await Promise.all(phones.map(phone => phone.act("pairing.scan", { token })));
  expect(scans.filter(response => response.ok)).toHaveLength(1);
  const winner = scans.findIndex(response => response.ok);
  await denied(scans[1 - winner]);
  const { matchCode } = await scans[winner].json();
  expect(matchCode).toBeTruthy();
  const confirmation = { requestId, matchCode };
  const status = await display.act("pairing.status", { requestId });
  expect(await status.json()).toMatchObject({ matchCode });

  await denied(await phones[winner].act("pairing.confirm", confirmation));
  const otherCode = matchCode === "000000" ? "111111" : "000000";
  await denied(await display.act("pairing.confirm", { requestId, matchCode: otherCode }));
  expect(await db.roomDevice.count({ where: { roomId } })).toBe(1);

  const commandId = crypto.randomUUID();
  const confirm = () => display.act("pairing.confirm", confirmation, commandId);
  const ack = await (await confirm()).json();
  expect(ack.ok).toBe(true);
  expect(await (await confirm()).json()).toEqual(ack);
  await denied(await display.act("pairing.confirm", confirmation));
  await denied(await phones[1 - winner].act("pairing.scan", { token }));

  expect(await db.roomMember.count({ where: { roomId } })).toBe(1);
  const devices = await db.roomDevice.findMany({ where: { roomId } });
  expect(devices).toHaveLength(2);
  expect(devices).toContainEqual(expect.objectContaining({
    sessionId: phones[winner].session.id, memberId: "leader", mode: "PLAYER",
  }));
  expect(devices).toContainEqual(expect.objectContaining({
    sessionId: display.session.id, memberId: "leader", mode: "DISPLAY",
  }));
});

test("a previous host tenure cannot authorize a phone even if the same host returns", async () => {
  const code = "PAIRBB";
  const { roomId, display, token, requestId } = await setup(code);
  const phone = await device(code);
  const scan = await phone.act("pairing.scan", { token });
  expect(scan.ok).toBe(true);
  const { matchCode } = await scan.json();
  await db.room.update({ where: { id: roomId }, data: { hostEpoch: { increment: 2 } } });
  await denied(await display.act("pairing.confirm", { requestId, matchCode }));
  await denied(await (await device(code)).act("pairing.scan", { token }));
  expect(await db.roomDevice.count({ where: { roomId } })).toBe(1);
});

test("revoking a scanned session before confirmation prevents linking it", async () => {
  const code = "PAIRCC";
  const { roomId, display, token, requestId } = await setup(code);
  const phone = await device(code);
  const scan = await phone.act("pairing.scan", { token });
  expect(scan.ok).toBe(true);
  const { matchCode } = await scan.json();
  await db.session.update({ where: { id: phone.session.id }, data: { revoked: true } });
  await denied(await display.act("pairing.confirm", { requestId, matchCode }));
  expect(await db.roomDevice.count({ where: { roomId } })).toBe(1);
});

test("an expired request cannot be consumed or refreshed by a retry", async () => {
  const code = "PAIRDD";
  const { roomId, token } = await setup(code);
  await db.pairing.update({ where: { roomId }, data: { expiresAt: new Date(0) } });
  await denied(await (await device(code)).act("pairing.scan", { token }));
});

test("initializing another tab preserves the active device", async () => {
  const first = await post("sessions", {});
  const cookie = first.headers.get("set-cookie")!.split(";")[0];
  const second = await post("sessions", {}, cookie);
  expect(second.headers.get("set-cookie")!.split(";")[0]).toBe(cookie);
});
