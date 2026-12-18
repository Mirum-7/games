import { expect, test } from "bun:test";
import type { RoomSnapshot } from "@games/api";
import { games } from "../games";
import { createRoomClient } from "./client";

const snapshot: RoomSnapshot = {
  phase: "LOBBY", standings: [], lobbyId: "lobby", scores: {}, ready: [], match: null, selectedGameId: null, settings: null, catalog: [],
  type: "state.snapshot", revision: 3, roomId: "room", viewerId: "first", memberId: "one",
  mode: "PLAYER", players: [], hostId: "one", hostEpoch: "1", actions: ["room.leave", "room.ready"], serverTime: 1,
};

function setup(post: NonNullable<Parameters<typeof createRoomClient>[2]>["post"]) {
  const browser = new EventTarget() as typeof window;
  let socket: WebSocket;
  const events: string[] = [];
  const client = createRoomClient("ABC123", event => events.push(event.id), {
    open: () => socket = { close() {} } as WebSocket,
    post,
  });
  const stop = client.start(browser, new EventTarget() as Document);
  function receive(data: object, target = socket) {
    target.onmessage!(new MessageEvent("message", { data: JSON.stringify(data) }));
  }
  receive(snapshot);
  return { ...client, stop, receive, state: client.store.getState, browser, events, socket: () => socket };
}

test("offline views are read-only until reauthorized and old sockets cannot restore data", async () => {
  let calls = 0;
  const c = setup(async () => { calls++; return { status: 200 }; });
  try {
    const old = c.socket();
    c.browser.dispatchEvent(new Event("offline"));
    expect(c.state().status).toBe("offline");
    expect(c.state().snapshot).toEqual(snapshot);
    c.browser.dispatchEvent(new Event("online"));
    c.receive({ ...snapshot, revision: 2 });
    await c.send("first", "room.leave", {});
    expect(c.state().status).toBe("offline");
    c.receive({ ...snapshot, viewerId: "second" });
    c.receive({ ...snapshot, revision: 9 }, old);
    expect(c.state().snapshot?.viewerId).toBe("second");
    await c.send("first", "room.leave", {});
    expect(calls).toBe(0);
    c.socket().onclose!.call(c.socket(), { code: 1008 } as CloseEvent);
    expect(c.state()).toEqual({ status: "denied" });
  } finally { c.stop(); }
});

test("acknowledgments trigger recovery and a denial clears all data", async () => {
  const c = setup(async (_, command) => command.action === "room.snapshot"
    ? { status: 200, snapshot: { ...snapshot, revision: 4 } }
    : { status: 200, revision: 4 });
  try {
    await c.send("first", "room.ready", { ready: "true" });
    await Promise.resolve();
    expect(c.state().snapshot?.revision).toBe(4);
    c.receive({ type: "event", kind: "host.changed", id: "change", revision: 4 });
    expect(c.events).toEqual(["change"]);
  } finally { c.stop(); }
  const denied = setup(async () => ({ status: 401 }));
  try {
    await denied.send("first", "room.leave", {});
    expect(denied.state()).toEqual({ status: "denied" });
  } finally { denied.stop(); }
});

test("retry preserves the original intent only in the same viewer context", async () => {
  const ids: string[] = [];
  const targets: string[] = [];
  const c = setup(async (_, command) => {
    if (command.action === "room.snapshot") return { status: 200, snapshot };
    ids.push(command.commandId);
    targets.push(command.payload.target);
    throw new Error("Offline");
  });
  try {
    const payload = { target: "original" };
    await c.send("first", "room.leave", payload);
    payload.target = "changed";
    const retry = c.state().retry!;
    expect(ids).toHaveLength(1);
    retry();
    expect(ids).toEqual([ids[0], ids[0]]);
    expect(targets).toEqual(["original", "original"]);
    c.receive({ ...snapshot, viewerId: "second" });
    retry();
    expect(c.state().pending).toBeUndefined();
    expect(c.state().retry).toBeUndefined();
    expect(ids).toHaveLength(2);
  } finally { c.stop(); }
});

test("a forbidden command drops cached data and rechecks membership even if the device went offline", async () => {
  for (const offline of [false, true]) {
    const c = setup(async () => ({ status: 403 }));
    try {
      const old = c.socket();
      const request = c.send("first", "room.leave", {});
      if (offline) c.browser.dispatchEvent(new Event("offline"));
      await request;
      expect(c.state()).toEqual({ status: "offline" });
      expect(c.socket()).not.toBe(old);
      c.receive(snapshot);
      expect(c.state().status).toBe("live");
    } finally { c.stop(); }
  }
});

test("a snapshot denial clears the stale screen during reconnect", async () => {
  const result = Promise.withResolvers<{ status: number }>();
  const c = setup(async (_, command) => command.action === "room.snapshot"
    ? result.promise : { status: 200, revision: 5 });
  try {
    await c.send("first", "room.ready", { ready: "true" });
    c.browser.dispatchEvent(new Event("offline"));
    result.resolve({ status: 403 });
    await Bun.sleep(0);
    expect(c.state()).toEqual({ status: "denied" });
  } finally { c.stop(); }
});

test("reconnecting in a new round drops pending drafts and stale retry callbacks", async () => {
  const submitted: string[] = [];
  const c = setup(async (_, command) => {
    if (command.action === "room.snapshot") return { status: 200 };
    submitted.push(command.payload.input);
    throw new Error("Offline");
  });
  const first = { ...snapshot, actions: ["match.act"], match: { id: "m", roundId: "1" } };
  const draft = { matchId: "m", roundId: "1", name: "fixture.advance", input: "{}" };
  try {
    c.receive(first);
    await c.send("first", "match.act", draft);
    const retry = c.state().retry!;
    c.browser.dispatchEvent(new Event("online"));
    c.receive({ ...first, viewerId: "next", revision: 4, match: { id: "m", roundId: "2" } });
    retry();
    await c.send("first", "match.act", draft);
    expect(submitted).toEqual(["{}"]);
    expect(c.state().retry).toBeUndefined();
  } finally { c.stop(); }
});

test("animate a live results transition but skip missed gains on reconnect", () => {
  for (const reconnect of [false, true]) {
    const c = setup(async () => ({ status: 200 }));
    try {
      c.receive({ ...snapshot, phase: "RESULTS", viewerId: "results" });
      if (reconnect) c.browser.dispatchEvent(new Event("online"));
      c.receive({ ...snapshot, phase: "STANDINGS", viewerId: "standings" });
      expect(!!c.state().animateStandings).toBe(!reconnect);
      c.receive({ ...snapshot, phase: "FINALE", viewerId: "finale" });
      expect(c.state().animateStandings).toBeUndefined();
    } finally { c.stop(); }
  }
});

test("only a changed assignment invalidates a failed Words submission, even before the failure arrives", async () => {
  const { actionVersion } = games.find(game => game.manifest.id === "words")!;
  for (const late of [false, true]) {
    const response = Promise.withResolvers<{ status: number }>();
    let submissions = 0;
    const frame = (revision: number, version: string) => ({
      ...snapshot, revision, actions: ["match.act"],
      match: { gameId: "words", id: "m", roundId: "setup", view: { assignment: { version } } },
    });
    const c = setup(async (_, command) => {
      if (command.action === "room.snapshot") return { status: 200, snapshot };
      submissions++;
      return response.promise;
    });
    try {
      c.receive(frame(4, "1"));
      const send = () => c.send("first", "match.act", {
        matchId: "m", roundId: "setup", name: "words.submit", input: '{"version":"1","word":"ice"}',
      }, next => actionVersion(next.match?.view) === "1");
      const request = send();
      if (late) c.receive(frame(6, "2"));
      response.resolve({ status: 503 });
      await request;
      const retry = c.state().retry;
      if (!late) {
        c.receive(frame(5, "1"));
        expect(retry).toBeFunction();
        expect(c.state().retry).toBe(retry);
        c.receive(frame(6, "2"));
        retry!();
      }
      expect(c.state().retry).toBeUndefined();
      expect(c.state().error).toBeUndefined();
      expect(c.state().pending).toBeUndefined();
      await send();
      expect(submissions).toBe(1);
    } finally { c.stop(); }
  }
});

test("settings stay pending until the acknowledged lobby is available for start", async () => {
  const request = Promise.withResolvers<void>();
  const response = Promise.withResolvers<{ status: number; snapshot: RoomSnapshot }>();
  const c = setup(async (_, command) => {
    if (command.action === "room.snapshot") {
      request.resolve();
      return response.promise;
    }
    return { status: 200, revision: 4 };
  });
  try {
    c.receive({ ...snapshot, actions: ["room.configure", "match.start"] });
    const save = c.send("first", "room.configure", {});
    await request.promise;
    expect(c.state().pending?.action).toBe("room.configure");
    const updated = { ...snapshot, revision: 4, viewerId: "second", lobbyId: "new" };
    c.receive(updated);
    response.resolve({ status: 200, snapshot: updated });
    await save;
    expect(c.state().pending).toBeUndefined();
    expect(c.state().snapshot?.lobbyId).toBe("new");
  } finally { c.stop(); }
});

test("leaving clears the room whether the acknowledgment or socket close arrives first", async () => {
  for (const socketFirst of [true, false]) {
    const c = setup(async () => ({ status: 200, revision: 4 }));
    try {
      const socket = c.socket();
      const leave = c.send("first", "room.leave", {});
      const close = () => socket.onclose!.call(socket, { code: 1008 } as CloseEvent);
      if (socketFirst) close();
      await leave;
      if (!socketFirst) close();
      expect(c.state()).toEqual({ status: "left" });
    } finally { c.stop(); }
  }
});

test("a lost leave response returns home only if membership is gone", async () => {
  for (const active of [true, false]) {
    const c = setup(async (_, command) => {
      if (command.action === "room.leave") throw new Error("Response lost");
      return active ? { status: 200, snapshot } : { status: 403 };
    });
    try {
      await c.send("first", "room.leave", {});
      await Bun.sleep(0);
      if (active) {
        expect(c.state().status).toBe("live");
        c.socket().onclose!.call(c.socket(), { code: 1008 } as CloseEvent);
        expect(c.state().status).toBe("denied");
      } else expect(c.state()).toEqual({ status: "left" });
    } finally { c.stop(); }
  }
});
