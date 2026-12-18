"use client";

import Link from "next/link";
import { useEffect, useMemo, type ReactNode } from "react";
import { GameProvider, type ClientGame } from "@games/sdk/react";
import { Button } from "@games/ui";
import { useStore } from "zustand";
import type { RoomSnapshot } from "@games/api";
import { createRoomClient } from "./client";

type Props = {
  code: string;
  mode: RoomSnapshot["mode"];
  games?: readonly ClientGame[];
  children?: (snapshot: RoomSnapshot, send: (action: string, payload: Record<string, string>) => void, animate: boolean) => ReactNode;
};

export function RoomView({ code, mode, children, games = [] }: Props) {
  const client = useMemo(() => createRoomClient(code), [code]);
  useEffect(() => client.start(), [client]);
  const { snapshot, status, error, pending, retry, animateStandings } = useStore(client.store);

  if (status === "denied") return <p role="alert">Доступ к комнате закрыт. <Link href="/">На главную</Link></p>;
  if (!snapshot) return <p role="status">Подключаемся к комнате…</p>;
  if (snapshot.mode !== mode) return <ModeConflict />;
  const offline = status !== "live";
  const { match, viewerId } = snapshot;
  const game = games.find(g => g.manifest.id === match?.gameId);
  const Screen = snapshot.mode === "DISPLAY" ? game?.Display ?? game?.Screen : game?.Screen;
  return (
    <>
      <p role="status">{offline ? "Нет связи. Данные могут устареть" : ""}</p>
      <fieldset className="min-w-0" disabled={offline || !!pending} key={snapshot.viewerId}>
        {match && Screen && match.status === "LIVE" ? (
          <GameProvider value={{
            view: match.view,
            actions: offline || pending ? [] : match.actions,
            send(name, input) {
              if (match.actions.includes(name)) void client.send(viewerId, "match.act", {
                matchId: match.id, roundId: match.roundId, name, input: JSON.stringify(input),
              });
            },
          }}>
            <Screen />
          </GameProvider>
        ) : null}
        {children ? children(snapshot, (action, payload) => client.send(snapshot.viewerId, action, payload), !!animateStandings) :
          (!Screen || match?.status !== "LIVE") && <ul>{snapshot.players.map(player => <li key={player.id}>{player.name}</li>)}</ul>}
      </fieldset>
      {error && <p role="alert">{error}</p>}
      {retry && <Button disabled={offline} onClick={retry}>Повторить</Button>}
    </>
  );
}

export function ModeConflict() {
  return <p role="alert">Этот браузер уже подключён к комнате в другом режиме.
    Откройте комнату на другом устройстве или в отдельном профиле браузера. <Link href="/">На главную</Link></p>;
}
