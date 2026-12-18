import { api, createCommand, timeout, type Command } from "../api";
import type { RoomSnapshot } from "@games/api";
import { createStore } from "zustand/vanilla";

type RoomEvent = { type: "event"; id: string; revision: number; kind: "host.changed"; hostId: string };
type State = {
  status: "offline" | "live" | "denied" | "left";
  snapshot?: RoomSnapshot;
  animateStandings?: boolean;
  pending?: Command;
  error?: string;
  retry?: () => void;
  isCurrent?: (snapshot: RoomSnapshot) => boolean;
};

async function post(code: string, command: Command) {
  const { status, data } = await api().rooms({ code }).actions.post(command, timeout());
  return {
    status,
    revision: data && "revision" in data ? data.revision : undefined,
    snapshot: data && "snapshot" in data ? data.snapshot : undefined,
  };
}

type Transport = {
  post(code: string, command: Command): Promise<{ status: number; revision?: number; snapshot?: RoomSnapshot }>;
  open(code: string): WebSocket;
};

const transport: Transport = {
  post,
  open: (code: string) => new WebSocket(`/api/v1/rooms/${encodeURIComponent(code)}/presence`),
};

export function createRoomClient(code: string, onEvent?: (event: RoomEvent) => void, io = transport) {
  const store = createStore<State>(() => ({ status: "offline" }));
  const { getState, setState } = store;
  let refreshId = 0;
  let socket: WebSocket | undefined;
  let timer: ReturnType<typeof setTimeout>;
  let attempts = 0;
  let stopped = true;
  let leaveUnconfirmed = false;

  function accessLost() {
    disconnect(getState().pending?.action === "room.leave" || leaveUnconfirmed ? "left" : "denied");
  }

  function disconnect(status: "offline" | "denied" | "left" = "offline") {
    if (getState().status === "denied" || getState().status === "left") return;
    clearTimeout(timer);
    const previous = socket;
    socket = undefined;
    previous?.close();
    if (status !== "offline") {
      stopped = true;
      setState({ status }, true);
    } else {
      setState({ status: "offline" });
      if (!stopped) timer = setTimeout(connect, Math.min(15000, 500 * 2 ** attempts++) * (0.5 + Math.random() / 2));
    }
  }

  function accept(snapshot: RoomSnapshot) {
    const { snapshot: current, isCurrent } = getState();
    if (current && current.roomId === snapshot.roomId && current.revision > snapshot.revision) return;
    attempts = 0;
    leaveUnconfirmed = false;
    const changed = current?.viewerId !== snapshot.viewerId || current?.roomId !== snapshot.roomId;
    const animateStandings = getState().status === "live" && current?.phase === "RESULTS" &&
      snapshot.phase === "STANDINGS" && current.roomId === snapshot.roomId && current.match?.id === snapshot.match?.id;
    const obsolete = isCurrent && !isCurrent(snapshot);
    setState({ ...(changed ? {} : getState()), status: "live", snapshot,
      ...(obsolete ? { pending: undefined, retry: undefined, isCurrent: undefined, error: undefined } : {}),
      ...(animateStandings ? { animateStandings: true } : {}),
    }, true);
    clearTimeout(timer);
    // The server sends a fresh projection at least every 15 seconds.
    timer = setTimeout(connect, 30000);
  }

  async function refresh() {
    const current = socket;
    if (!current || getState().status !== "live") return;
    const viewer = getState().snapshot?.viewerId;
    const request = ++refreshId;
    const result = await io.post(code, createCommand("room.snapshot"))
      .catch(() => undefined);
    if (request !== refreshId || viewer !== getState().snapshot?.viewerId) return;
    if (current !== socket && getState().status === "live") return;
    if (result?.status === 403) return accessLost();
    if (result?.status === 401 || result?.status === 410) return disconnect("denied");
    if (current !== socket) return;
    if (result?.snapshot && result.snapshot.viewerId !== viewer) {
      setState({ status: "offline" }, true);
      connect();
    } else if (result?.snapshot) accept(result.snapshot);
    else disconnect();
  }

  function connect() {
    if (stopped) return;
    clearTimeout(timer);
    const previous = socket;
    socket = undefined;
    previous?.close();
    setState({ status: "offline" });
    const current = socket = io.open(code);
    timer = setTimeout(disconnect, 10000);
    current.onclose = event => {
      if (current !== socket) return;
      if (event.code !== 1008) return disconnect();
      // The room can revoke this socket before the leave acknowledgment arrives.
      accessLost();
    };
    current.onmessage = event => {
      if (current !== socket) return;
      const frame: RoomSnapshot | RoomEvent = JSON.parse(event.data);
      if (frame.type === "state.snapshot") accept(frame);
      if (frame.type === "event" && frame.revision === getState().snapshot?.revision) onEvent?.(frame);
    };
  }

  async function submit(command: Command, isCurrent?: State["isCurrent"]) {
    const { snapshot, status, pending } = getState();
    if (!snapshot || status !== "live" || pending || (isCurrent && !isCurrent(snapshot)) || !snapshot.actions.includes(command.action)) return;
    leaveUnconfirmed = false;
    setState({
      pending: command, error: undefined, retry: undefined,
      isCurrent,
    });
    const current = socket;
    const result = await io.post(code, command).catch(() => undefined);
    if (getState().pending !== command) return;
    if (command.action === "room.leave" && result?.status === 200 && result.revision !== undefined) {
      return disconnect("left");
    }
    // A settings change keeps Start available, but its old lobby ID is already invalid.
    if (command.action === "room.configure" && current === socket && result?.revision !== undefined &&
        result.revision > getState().snapshot!.revision) {
      await refresh();
      if (getState().pending === command) setState({ pending: undefined });
      return;
    }
    setState({ pending: undefined, isCurrent: undefined });
    if (current !== socket && getState().status === "live") return;
    if (result?.status === 403) {
      // A forbidden action need not mean the viewer lost room access.
      setState({ status: "offline" }, true);
      connect();
    } else if (result?.status === 401 || result?.status === 410) {
      disconnect("denied");
    } else if (current !== socket || !result || result.status >= 429) {
      // A lost response can be followed by a membership denial on refresh.
      leaveUnconfirmed = command.action === "room.leave";
      const retry = () => {
        if (getState().retry === retry) void submit(command, isCurrent);
      };
      setState({
        error: "Не удалось подтвердить действие", retry,
        isCurrent,
      });
      void refresh();
    } else if (result.revision === undefined) {
      setState({ error: "Действие отклонено" });
      void refresh();
    } else if (result.revision > getState().snapshot!.revision) {
      void refresh();
    }
  }

  function start(browser = window, page = document) {
    stopped = false;
    connect();
    function resume() {
      if (!page.hidden) connect();
    }
    const offline = () => disconnect();
    browser.addEventListener("offline", offline);
    browser.addEventListener("online", connect);
    page.addEventListener("visibilitychange", resume);
    return () => {
      stopped = true;
      disconnect();
      browser.removeEventListener("offline", offline);
      browser.removeEventListener("online", connect);
      page.removeEventListener("visibilitychange", resume);
    };
  }

  function send(viewerId: string, action: string, payload: Record<string, string>, isCurrent?: State["isCurrent"]) {
    if (getState().snapshot?.viewerId !== viewerId) return;
    return submit(createCommand(action, payload), isCurrent);
  }
  return { store, start, send };
}
