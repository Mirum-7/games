"use client";

import { useEffect, useMemo, type ReactNode } from "react";
import { useStore } from "zustand";
import type { RoomSnapshot } from "@games/api";
import { createRoomClient } from "./client";

type Props = {
  code: string;
  children?: (snapshot: RoomSnapshot, send: (action: string, payload: Record<string, string>) => void) => ReactNode;
};

export function RoomView({ code, children }: Props) {
  const client = useMemo(() => createRoomClient(code), [code]);
  useEffect(() => client.start(), [client]);
  const { snapshot, status, error, pending, retry } = useStore(client.store);

  if (status === "denied") return <p role="alert">Доступ к комнате закрыт</p>;
  if (!snapshot) return <p role="status">Подключаемся к комнате…</p>;
  const offline = status !== "live";
  return (
    <>
      <p role="status">{offline ? "Нет связи. Данные могут устареть" : ""}</p>
      <fieldset disabled={offline || !!pending} key={snapshot.viewerId}>
        {children ? children(snapshot, (action, payload) => client.send(snapshot.viewerId, action, payload)) :
          <ul>{snapshot.players.map(player => <li key={player.id}>{player.name}</li>)}</ul>}
      </fieldset>
      {error && <p role="alert">{error}</p>}
      {retry && <button disabled={offline} onClick={retry}>Повторить</button>}
    </>
  );
}
