import { expect, test } from "bun:test";
import { entryCommand, failure } from "./api";

const create = { mode: "DISPLAY", name: "Host", password: "example" } as const;

test("creation retries reuse the command ID only for the same intent", () => {
  const first = entryCommand(create);
  expect(first.action).toBe("room.create");
  expect(first.payload).toEqual(create);
  expect(entryCommand({ ...create }, first).commandId).toBe(first.commandId);
  expect(entryCommand({ ...create, password: "changed" }, first).commandId).not.toBe(first.commandId);
});

test("invitations never send creation credentials and a paired phone keeps its host name", () => {
  const display = { ...create, code: "K7MD42" };
  const player = { ...display, mode: "PLAYER" } as const;
  expect(entryCommand(display).payload).toEqual({ mode: "DISPLAY" });
  expect(entryCommand(player).payload).toEqual({ mode: "PLAYER", name: "Host" });
  const seat = entryCommand({ ...player, seat: true });
  expect(seat.action).toBe("room.join");
  expect(seat.payload).toEqual({ mode: "PLAYER" });
  expect(entryCommand({ ...player, code: "ABCDEF" }, seat).commandId).not.toBe(seat.commandId);
});

test("room capacity has a distinct explanation for players and paired hosts", () => {
  const full = failure(409, false, { error: { code: "room_full" } });
  expect(full).toContain("12");
  expect(full).not.toBe(failure(409, false, { error: { code: "conflict" } }));
});
